
local SCAN_INTERVAL <const> = 500
local SUSPENDED_INTERVAL <const> = 150
local EPSILON <const> = 0.0006
local PROXIMITY_EPSILON <const> = 0.02

local KEY_CONTROLS <const> = {
    E = { control = 38, pad = "b_8" },
    F = { control = 23, pad = "b_15" },
    G = { control = 47 },
    H = { control = 74 },
    Q = { control = 44, pad = "b_9" },
    R = { control = 45, pad = "b_13" },
    X = { control = 73, pad = "b_12" },
    Y = { control = 246 },
    Z = { control = 20 },
    T = { control = 245 },
    U = { control = 303 },
    K = { control = 311 },
    L = { control = 182 },
    M = { control = 244 },
    B = { control = 29 },
    C = { control = 26 },
    SPACE = { control = 22, pad = "b_14" },
    RETURN = { control = 191, pad = "b_12" },
    ENTER = { control = 191, pad = "b_12" },
    BACK = { control = 177, pad = "b_13" },
    BACKSPACE = { control = 177, pad = "b_13" },
    TAB = { control = 37, pad = "b_8" },
    LSHIFT = { control = 21 },
    LCONTROL = { control = 36 },
    LMENU = { control = 19 },
    ["1"] = { control = 157 }, ["2"] = { control = 158 }, ["3"] = { control = 160 },
    ["4"] = { control = 164 }, ["5"] = { control = 165 }, ["6"] = { control = 159 },
    ["7"] = { control = 161 }, ["8"] = { control = 162 }, ["9"] = { control = 163 },
    F1 = { control = 288 }, F2 = { control = 289 }, F3 = { control = 170 },
    F5 = { control = 166 }, F6 = { control = 167 }, F7 = { control = 168 },
    LMB = { control = 24 }, RMB = { control = 25 },
}

local KEY_ALIASES <const> = {
    SPACEBAR = "SPACE", ESCAPE = "BACK", SHIFT = "LSHIFT", CTRL = "LCONTROL",
    CONTROL = "LCONTROL", ALT = "LMENU", MOUSE1 = "LMB", MOUSE2 = "RMB",
}

---@class zUIInteraction
---@field id string
---@field nui number
---@field resource string
---@field coords vector3|nil
---@field entity number|nil
---@field offset vector3|nil
---@field bone string|number|nil
---@field label string
---@field key string
---@field pad string|nil
---@field control number
---@field distance number
---@field interact_distance number
---@field can_interact function|nil
---@field on_select function|nil
---@field theme_name string
---@field allowed boolean   -- last CanInteract result
---@field busy boolean      -- OnSelect currently running
---@field bone_index number|nil

local interactions = {}
local candidates = {}
local sequence = 0
local scan_running = false
local frame_running = false
local enabled = true
local active_id = nil
local last_sent = {}
local last_sent_count = 0
local last_gamepad = nil
local hide_until = 0

local function Debug(message, data)
    if UTILS.DebugLog then UTILS.DebugLog("interaction", message, data) end
end

local function ResolveKey(key, control)
    if control ~= nil then
        assert(math.type(control) == "integer", "zUI.AddInteraction: 'Control' must be an integer control id.")
        local name = key and tostring(key):upper() or "E"
        return name, control, KEY_CONTROLS[name] and KEY_CONTROLS[name].pad
    end
    local name = tostring(key or "E"):upper():gsub("^INPUT_", "")
    name = KEY_ALIASES[name] or name
    local entry = KEY_CONTROLS[name]
    if not entry then
        return error(("zUI.AddInteraction: unsupported key '%s'. Pass 'Control' (control id) to use another key."):format(tostring(key)), 3)
    end
    return name, entry.control, entry.pad
end

local function ResolveTheme(name, fn)
    local theme = zUI.GetTheme(name)
    if type(theme.interaction) ~= "table" then
        return error(("%s: theme '%s' does not define an 'interaction' section."):format(fn, name), 3)
    end
    return theme.interaction
end

local function SendDefinition(interaction, theme)
    SendNUIMessage({
        action = "zUIv3:webapp:interaction:set",
        data = {
            id = interaction.nui,
            label = interaction.label,
            key = interaction.key,
            pad = interaction.pad,
            theme = theme or ResolveTheme(interaction.theme_name, "zUI.AddInteraction"),
        },
    })
end

local function GetWorldPosition(interaction)
    local entity = interaction.entity
    if not entity then return interaction.coords end
    if not DoesEntityExist(entity) then return nil end

    local offset = interaction.offset
    if interaction.bone ~= nil then
        if not interaction.bone_index then
            interaction.bone_index = type(interaction.bone) == "number"
                and GetPedBoneIndex(entity, interaction.bone)
                or GetEntityBoneIndexByName(entity, interaction.bone)
        end
        if interaction.bone_index and interaction.bone_index ~= -1 then
            local position = GetWorldPositionOfEntityBone(entity, interaction.bone_index)
            return offset and position + offset or position
        end
    end
    if offset then
        return GetOffsetFromEntityInWorldCoords(entity, offset.x, offset.y, offset.z)
    end
    return GetEntityCoords(entity)
end

local function SetActive(interaction)
    local id = interaction and interaction.id or nil
    if id == active_id then return end
    local previous = active_id and interactions[active_id]
    active_id = id
    if previous then UTILS.Emit("interaction:leave", { uid = previous.id }) end
    if interaction then UTILS.Emit("interaction:enter", { uid = interaction.id }) end
end

local function SendFrame(items, count)
    SendNUIMessage({ action = "zUIv3:webapp:interaction:frame", data = { items = items } })
    last_sent_count = count
end

local function ClearScreen()
    SetActive(nil)
    if last_sent_count > 0 then
        last_sent = {}
        SendFrame({}, 0)
    end
end

local function IsSuspended()
    return not enabled
        or UTILS.ClosingAll
        or GetGameTimer() < hide_until
        or IsPauseMenuActive()
        or IsScreenFadedOut()
        or (UTILS.IsModalOpen and UTILS.IsModalOpen())
        or (UTILS.IsKeybindCapturing and UTILS.IsKeybindCapturing())
end

local function Select(interaction, position, distance)
    if interaction.busy then return end
    interaction.busy = true
    local payload = {
        uid = interaction.id,
        entity = interaction.entity,
        coords = position,
        distance = distance,
    }
    UTILS.Emit("interaction:select", payload)
    if not interaction.on_select then
        interaction.busy = false
        return
    end
    CreateThread(function()
        local ok, err = pcall(interaction.on_select, payload)
        if not ok then
            print(("^1[zUI] Interaction '%s' OnSelect error: %s^7"):format(interaction.id, err))
        end
        interaction.busy = false
    end)
end

local function FrameLoop()
    if frame_running then return end
    frame_running = true
    CreateThread(function()
        local player = PlayerPedId()
        local frame_count = 0
        while #candidates > 0 do
            if IsSuspended() then
                ClearScreen()
                Wait(SUSPENDED_INTERVAL)
            else
                frame_count += 1
                if frame_count % 60 == 0 then player = PlayerPedId() end
                local origin = GetEntityCoords(player)
                local items, count, changed = {}, 0, false
                local best, best_distance, best_position = nil, math.huge, nil

                for i = 1, #candidates do
                    local interaction = candidates[i]
                    local position = interactions[interaction.id] and GetWorldPosition(interaction)
                    if position then
                        local distance = #(origin - position)
                        if distance <= interaction.distance then
                            local on_screen, x, y = GetScreenCoordFromWorldCoord(position.x, position.y, position.z)
                            if on_screen then
                                local span = interaction.distance - interaction.interact_distance
                                local proximity = span > 0
                                    and 1.0 - math.min(1.0, math.max(0.0, (distance - interaction.interact_distance) / span))
                                    or 1.0
                                local in_range = interaction.allowed and distance <= interaction.interact_distance
                                if in_range and distance < best_distance then
                                    best, best_distance, best_position = interaction, distance, position
                                end
                                count += 1
                                items[count] = { id = interaction.nui, x = x, y = y, p = proximity }
                            end
                        end
                    end
                end

                local best_nui = best and best.nui
                if count ~= last_sent_count then changed = true end
                local sent = {}
                for i = 1, count do
                    local item = items[i]
                    item.a = item.id == best_nui
                    local previous = last_sent[item.id]
                    if not changed and (not previous
                        or previous.a ~= item.a
                        or math.abs(previous.x - item.x) > EPSILON
                        or math.abs(previous.y - item.y) > EPSILON
                        or math.abs(previous.p - item.p) > PROXIMITY_EPSILON) then
                        changed = true
                    end
                    sent[item.id] = item
                end

                local gamepad = not IsUsingKeyboard(0)
                if gamepad ~= last_gamepad then
                    last_gamepad = gamepad
                    SendNUIMessage({ action = "zUIv3:webapp:interaction:device", data = { gamepad = gamepad } })
                end

                if changed then
                    last_sent = sent
                    SendFrame(items, count)
                end

                SetActive(best)
                if best and IsControlJustReleased(0, best.control) then
                    Select(best, best_position, best_distance)
                end
                Wait(0)
            end
        end
        ClearScreen()
        frame_running = false
    end)
end

local function Scan()
    local origin = GetEntityCoords(PlayerPedId())
    local list = {}
    for _, interaction in pairs(interactions) do
        local position = GetWorldPosition(interaction)
        if position and #(origin - position) <= interaction.distance then
            if interaction.can_interact then
                local ok, result = pcall(interaction.can_interact, interaction.id)
                interaction.allowed = ok and result ~= false
                if not ok then
                    print(("^1[zUI] Interaction '%s' CanInteract error: %s^7"):format(interaction.id, result))
                end
            else
                interaction.allowed = true
            end
            if interaction.allowed then list[#list + 1] = interaction end
        end
    end
    candidates = list
    if #list > 0 then FrameLoop() end
end

local function ScanLoop()
    if scan_running then return end
    scan_running = true
    CreateThread(function()
        while next(interactions) do
            Scan()
            Wait(SCAN_INTERVAL)
        end
        candidates = {}
        scan_running = false
    end)
end

local function ApplyOptions(target, options, fn, creating)
    local coords, entity = options.Coords, options.Entity
    if creating then
        assert(coords ~= nil or entity ~= nil, ("%s: 'Coords' or 'Entity' is required."):format(fn))
    end
    if coords ~= nil then
        assert(type(coords) == "vector3", ("%s: 'Coords' must be a vector3."):format(fn))
        target.coords, target.entity = coords, nil
    end
    if entity ~= nil then
        assert(math.type(entity) == "integer", ("%s: 'Entity' must be an entity handle."):format(fn))
        target.entity, target.coords, target.bone_index = entity, nil, nil
    end
    if options.Offset ~= nil then
        assert(type(options.Offset) == "vector3", ("%s: 'Offset' must be a vector3."):format(fn))
        target.offset = options.Offset
    end
    if options.Bone ~= nil then
        assert(type(options.Bone) == "string" or math.type(options.Bone) == "integer", ("%s: 'Bone' must be a bone name or ped bone id."):format(fn))
        target.bone, target.bone_index = options.Bone, nil
    end
    if options.Label ~= nil or creating then
        local label = options.Label or UTILS.T("interaction.default_label")
        assert(type(label) == "string", ("%s: 'Label' must be a string."):format(fn))
        target.label = label
    end
    if options.Key ~= nil or options.Control ~= nil or creating then
        target.key, target.control, target.pad = ResolveKey(options.Key or target.key, options.Control)
    end
    if options.Distance ~= nil or creating then
        local distance = options.Distance or 5.0
        assert(type(distance) == "number" and distance > 0, ("%s: 'Distance' must be a positive number."):format(fn))
        target.distance = distance
    end
    if options.InteractDistance ~= nil or creating then
        local interact = options.InteractDistance or 1.5
        assert(type(interact) == "number" and interact > 0, ("%s: 'InteractDistance' must be a positive number."):format(fn))
        target.interact_distance = interact
    end
    target.interact_distance = math.min(target.interact_distance, target.distance)
    if options.CanInteract ~= nil then
        assert(options.CanInteract == false or UTILS.IsCallable(options.CanInteract), ("%s: 'CanInteract' must be a function."):format(fn))
        target.can_interact = options.CanInteract or nil
    end
    if options.OnSelect ~= nil then
        assert(options.OnSelect == false or UTILS.IsCallable(options.OnSelect), ("%s: 'OnSelect' must be a function."):format(fn))
        target.on_select = options.OnSelect or nil
    end
    if options.Theme ~= nil or creating then
        local theme = options.Theme or CONFIG.default_theme
        assert(type(theme) == "string" and theme ~= "", ("%s: 'Theme' must be a theme name."):format(fn))
        target.theme_name = theme
    end
end

---@param options table { Coords|Entity, Offset?, Bone?, Label?, Key?, Control?, Distance?, InteractDistance?, CanInteract?, OnSelect?, Theme? }
---@return string id
function zUI.AddInteraction(options)
    assert(type(options) == "table", "zUI.AddInteraction: 'options' must be a table.")
    local interaction = { allowed = options.CanInteract == nil, busy = false }
    ApplyOptions(interaction, options, "zUI.AddInteraction", true)
    local theme = ResolveTheme(interaction.theme_name, "zUI.AddInteraction")

    local resource = GetInvokingResource() or CACHE["resource"]
    sequence += 1
    interaction.id = ("zUI.InteractionIdentifier@%s#%s"):format(resource, sequence)
    interaction.nui = sequence
    interaction.resource = resource
    interactions[interaction.id] = interaction

    SendDefinition(interaction, theme)
    Debug("add", { id = interaction.id })
    ScanLoop()
    return interaction.id
end

---@param id string
---@param options table Same fields as zUI.AddInteraction (partial). `false` clears CanInteract/OnSelect.
function zUI.UpdateInteraction(id, options)
    assert(type(id) == "string", "zUI.UpdateInteraction: 'id' must be an interaction id.")
    assert(type(options) == "table", "zUI.UpdateInteraction: 'options' must be a table.")
    local interaction = interactions[id]
    if not interaction then
        return error(("zUI.UpdateInteraction: interaction '%s' does not exist."):format(id), 2)
    end
    ApplyOptions(interaction, options, "zUI.UpdateInteraction", false)
    if options.CanInteract == false then interaction.allowed = true end
    if options.Label ~= nil or options.Key ~= nil or options.Control ~= nil or options.Theme ~= nil then
        SendDefinition(interaction, ResolveTheme(interaction.theme_name, "zUI.UpdateInteraction"))
    end
end

local function Remove(interaction)
    if active_id == interaction.id then SetActive(nil) end
    interactions[interaction.id] = nil
    last_sent[interaction.nui] = nil
    for i = #candidates, 1, -1 do
        if candidates[i] == interaction then table.remove(candidates, i) end
    end
    SendNUIMessage({ action = "zUIv3:webapp:interaction:remove", data = { id = interaction.nui } })
end

---@param id string
function zUI.RemoveInteraction(id)
    assert(type(id) == "string", "zUI.RemoveInteraction: 'id' must be an interaction id.")
    local interaction = interactions[id]
    if not interaction then
        return error(("zUI.RemoveInteraction: interaction '%s' does not exist."):format(id), 2)
    end
    Remove(interaction)
end

---@param id string
---@return boolean
function zUI.InteractionExists(id)
    return type(id) == "string" and interactions[id] ~= nil
end

---@param state boolean
function zUI.SetInteractionsEnabled(state)
    assert(type(state) == "boolean", "zUI.SetInteractionsEnabled: 'state' must be a boolean.")
    enabled = state
end

---@param duration number|nil
function UTILS.HideAllInteractions(duration)
    hide_until = GetGameTimer() + (duration or SCAN_INTERVAL)
    ClearScreen()
end

AddEventHandler("onClientResourceStop", function(resource)
    if resource == CACHE["resource"] then return end
    for _, interaction in pairs(interactions) do
        if interaction.resource == resource then Remove(interaction) end
    end
end)

RegisterNUICallback("zUIv3:webapp:interaction:sync", function(_, cb)
    cb({})
    last_sent, last_sent_count, last_gamepad = {}, 0, nil
    for _, interaction in pairs(interactions) do
        local ok, theme = pcall(ResolveTheme, interaction.theme_name, "zUI.AddInteraction")
        if ok then SendDefinition(interaction, theme) end
    end
end)
