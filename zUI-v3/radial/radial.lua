CACHE["radials"] = CACHE["radials"] or {}

local MAX_ITEMS_PER_RING <const> = 64
local STICK_DEADZONE <const> = 0.45
local STICK_INTERVAL <const> = 40
local DISABLED_CONTROLS <const> = { 1, 2, 24, 25, 257, 263, 140, 141, 142, 106, 199, 200 }
local DISABLED_PAD_CONTROLS <const> = { 30, 31, 22, 44, 45 }

local radials_by_uid = {}
local radial_counts = {}
local key_owners = {}
local registered_keys = {}
local collecting = nil
local session = nil
local loop_running = false

local function ToInt(value)
    local number = tonumber(value)
    return number and math.tointeger(number) or nil
end

local function DebugLog(message, data)
    if UTILS.DebugLog then UTILS.DebugLog("radial", message, data) end
end

local function IsBlocked()
    return UTILS.ClosingAll
        or (UTILS.IsModalOpen and UTILS.IsModalOpen())
        or (UTILS.IsKeybindCapturing and UTILS.IsKeybindCapturing())
        or IsPauseMenuActive()
end

function UTILS.AddRadialItem(fn_name, item)
    if not collecting then
        return error(("%s must be called inside a radial manager (zUI.SetRadialItems / zUI.RadialSubmenu)."):format(fn_name), 3)
    end
    if #collecting >= MAX_ITEMS_PER_RING then
        if not collecting.warned then
            collecting.warned = true
            print(("^3[zUI] Radial ring exceeds %s items, extra items are ignored.^7"):format(MAX_ITEMS_PER_RING))
        end
        return
    end
    collecting[#collecting + 1] = item
end

local function BuildRing(manager)
    local previous = collecting
    local items = {}
    collecting = items
    local ok, err = pcall(manager)
    collecting = previous
    items.warned = nil
    if not ok then
        print(("^1[zUI] Radial manager error: %s^7"):format(err))
    end
    return items
end

local function GetPath()
    local path = {}
    for i = 2, #session.stack do
        path[#path + 1] = session.stack[i].label
    end
    return path
end

local function SerializeRing()
    local ring = session.stack[#session.stack]
    local items = {}
    for i = 1, #ring.items do
        local item = ring.items[i]
        items[i] = {
            label = item.label,
            icon = item.icon,
            description = item.description,
            color = item.color,
            disabled = item.disabled,
            submenu = item.type == "submenu",
        }
    end
    return {
        depth = #session.stack,
        title = ring.label,
        path = GetPath(),
        items = items,
    }
end

local function SendRing(direction)
    local data = SerializeRing()
    data.direction = direction
    SendNUIMessage({ action = "zUIv3:webapp:radial:ring", data = data })
end

local function RestoreFocus(previous_focus)
    SetNuiFocusKeepInput(false)
    if (UTILS.IsModalOpen and UTILS.IsModalOpen()) or (UTILS.IsKeybindCapturing and UTILS.IsKeybindCapturing()) then
        return
    end
    SetNuiFocus(previous_focus, previous_focus)
end

local function CloseSession(reason)
    if not session then return false end
    local current = session
    session = nil
    SendNUIMessage({ action = "zUIv3:webapp:radial:hide" })
    RestoreFocus(current.previous_focus)
    DebugLog("close", { uid = current.radial.uid, reason = reason })
    UTILS.Emit("radial:close", { uid = current.radial.uid, reason = reason })
    return true
end

local function StartControlLoop()
    if loop_running then return end
    loop_running = true
    Citizen.CreateThread(function()
        local keep_input = true
        local last_stick = 0
        local stick_engaged = false

        while session do
            for i = 1, #DISABLED_CONTROLS do
                DisableControlAction(0, DISABLED_CONTROLS[i], true)
            end

            local modal_open = UTILS.IsModalOpen and UTILS.IsModalOpen()
            if keep_input == (modal_open == true) then
                keep_input = not modal_open
                SetNuiFocusKeepInput(keep_input)
            end

            if not modal_open and not IsUsingKeyboard(2) then
                for i = 1, #DISABLED_PAD_CONTROLS do
                    DisableControlAction(0, DISABLED_PAD_CONTROLS[i], true)
                end

                local now = GetGameTimer()
                local x = GetDisabledControlNormal(0, 30)
                local y = GetDisabledControlNormal(0, 31)
                if x * x + y * y >= STICK_DEADZONE * STICK_DEADZONE then
                    if now - last_stick >= STICK_INTERVAL then
                        last_stick = now
                        stick_engaged = true
                        SendNUIMessage({ action = "zUIv3:webapp:radial:input", data = { type = "stick", x = x, y = y } })
                    end
                elseif stick_engaged then
                    stick_engaged = false
                end

                if IsControlJustPressed(0, 201) then
                    SendNUIMessage({ action = "zUIv3:webapp:radial:input", data = { type = "confirm" } })
                elseif IsControlJustPressed(0, 202) then
                    SendNUIMessage({ action = "zUIv3:webapp:radial:input", data = { type = "back" } })
                end
            end

            Wait(0)
        end
        loop_running = false
    end)
end

local function OpenSession(obj, holding)
    if IsBlocked() then return false end
    if not obj.manager then
        print(("^3[zUI] zUI.OpenRadial: radial '%s' has no items (call zUI.SetRadialItems first).^7"):format(obj.uid))
        return false
    end

    if session then CloseSession("replaced") end

    local items = BuildRing(obj.manager)
    if IsBlocked() or session then return false end

    session = {
        radial = obj,
        stack = { { label = obj.title, manager = obj.manager, items = items } },
        holding = holding == true,
        previous_focus = IsNuiFocused(),
    }

    SetNuiFocus(true, true)
    SetNuiFocusKeepInput(true)
    SetCursorLocation(0.5, 0.5)

    local data = SerializeRing()
    data.uid = obj.uid
    data.radial_title = obj.title
    data.mode = obj.mode
    data.holding = session.holding
    data.theme = obj.theme
    SendNUIMessage({ action = "zUIv3:webapp:radial:open", data = data })

    DebugLog("open", { uid = obj.uid, mode = obj.mode, items = #items })
    UTILS.Emit("radial:open", { uid = obj.uid, mode = obj.mode })
    StartControlLoop()
    return true
end

local function OnKeyDown(key)
    local obj = radials_by_uid[key_owners[key]]
    if not obj then return end
    if UTILS.IsKeybindCapturing and UTILS.IsKeybindCapturing() then return end

    if session and session.radial == obj then
        if session.holding then return end
        CloseSession("toggle")
        return
    end
    OpenSession(obj, obj.mode == "hold")
end

local function OnKeyUp(key)
    if not session or session.radial.uid ~= key_owners[key] or not session.holding then return end
    session.holding = false
    SendNUIMessage({ action = "zUIv3:webapp:radial:input", data = { type = "release" } })
end

local function RegisterRadialKey(uid, key, mapping)
    local owner = key_owners[key]
    if owner and owner ~= uid and radials_by_uid[owner] then
        return error(("zUI.CreateRadial: key '%s' is already assigned to radial '%s'."):format(key, owner), 3)
    end
    local menu_owner = CACHE["key_mappings"] and CACHE["key_mappings"][key]
    if type(menu_owner) == "string" and not menu_owner:find("^zUI%.RadialIdentifier@") then
        return error(("zUI.CreateRadial: key '%s' is already assigned to '%s'."):format(key, menu_owner), 3)
    end

    key_owners[key] = uid
    if CACHE["key_mappings"] then CACHE["key_mappings"][key] = uid end
    if registered_keys[key] then return end
    registered_keys[key] = true

    local command = ("zUI.Radial@%s"):format(key)
    RegisterCommand("+" .. command, function() OnKeyDown(key) end, false)
    RegisterCommand("-" .. command, function() OnKeyUp(key) end, false)
    RegisterKeyMapping("+" .. command, mapping, "keyboard", key)
end

local function GetRadial(fn_name, radial)
    assert(type(radial) == "string", ("%s: 'radial' must be a radial UID."):format(fn_name))
    local obj = radials_by_uid[radial]
    if not obj then
        return error(("%s: radial '%s' does not exist."):format(fn_name, radial), 3)
    end
    return obj
end

---@param title string | nil
---@param theme string | nil
---@param key string | nil
---@param mapping string | nil
---@param mode "hold" | "toggle" | nil
---@return string
function zUI.CreateRadial(title, theme, key, mapping, mode)
    assert(title == nil or type(title) == "string", "zUI.CreateRadial: 'title' must be a string or nil.")
    assert(theme == nil or type(theme) == "string", "zUI.CreateRadial: 'theme' must be a string or nil.")
    assert(key == nil or type(key) == "string", "zUI.CreateRadial: 'key' must be a string or nil.")
    assert(mapping == nil or type(mapping) == "string", "zUI.CreateRadial: 'mapping' must be a string or nil.")
    assert((key == nil) == (mapping == nil), "zUI.CreateRadial: 'key' and 'mapping' must be provided together.")
    assert(mode == nil or mode == "hold" or mode == "toggle", "zUI.CreateRadial: 'mode' must be 'hold', 'toggle' or nil.")

    local theme_name = theme or CONFIG.default_theme
    local radial_theme = zUI.GetTheme(theme_name).radial
    if type(radial_theme) ~= "table" then
        return error(("zUI.CreateRadial: theme '%s' does not define a radial theme."):format(theme_name), 2)
    end

    local resource = GetInvokingResource() or GetCurrentResourceName()
    radial_counts[resource] = (radial_counts[resource] or 0) + 1

    local self = {
        uid = ("zUI.RadialIdentifier@%s#%s"):format(resource, radial_counts[resource]),
        resource = resource,
        title = title,
        theme = radial_theme,
        key = key,
        mode = mode or "toggle",
        manager = nil,
    }

    if key and mapping then
        RegisterRadialKey(self.uid, key, mapping)
    end

    radials_by_uid[self.uid] = self
    CACHE["radials"][resource] = CACHE["radials"][resource] or {}
    CACHE["radials"][resource][self.uid] = self
    return self.uid
end

---@param radial string
---@param manager fun()
function zUI.SetRadialItems(radial, manager)
    assert(UTILS.IsCallable(manager), "zUI.SetRadialItems: 'manager' must be a function.")
    local obj = GetRadial("zUI.SetRadialItems", radial)
    obj.manager = manager
    if session and session.radial == obj and #session.stack == 1 then
        session.stack[1].manager = manager
        session.stack[1].items = BuildRing(manager)
        SendRing("none")
    end
end

---@param radial string
---@param mode "hold" | "toggle"
function zUI.SetRadialMode(radial, mode)
    assert(mode == "hold" or mode == "toggle", "zUI.SetRadialMode: 'mode' must be 'hold' or 'toggle'.")
    GetRadial("zUI.SetRadialMode", radial).mode = mode
end

---@param radial string
---@param title string | nil
function zUI.SetRadialTitle(radial, title)
    assert(title == nil or type(title) == "string", "zUI.SetRadialTitle: 'title' must be a string or nil.")
    local obj = GetRadial("zUI.SetRadialTitle", radial)
    obj.title = title
    if session and session.radial == obj then
        session.stack[1].label = title
        if #session.stack == 1 then SendRing("none") end
    end
end

---@param radial string
---@return boolean opened
function zUI.OpenRadial(radial)
    local obj = GetRadial("zUI.OpenRadial", radial)
    if not obj.manager then
        return error(("zUI.OpenRadial: radial '%s' has no items (call zUI.SetRadialItems first)."):format(radial), 2)
    end
    return OpenSession(obj, false)
end

---@return boolean closed
function zUI.CloseRadial()
    return CloseSession("api")
end

---@param radial string | nil When given, only true if this radial is the open one.
---@return boolean
function zUI.IsRadialOpen(radial)
    assert(radial == nil or type(radial) == "string", "zUI.IsRadialOpen: 'radial' must be a radial UID or nil.")
    if not session then return false end
    return radial == nil or session.radial.uid == radial
end

function zUI.RefreshRadial()
    if not session then return end
    local ring = session.stack[#session.stack]
    ring.items = BuildRing(ring.manager)
    if session then SendRing("none") end
end

function UTILS.CloseRadial()
    CloseSession("close_all")
end

function UTILS.IsRadialOpen()
    return session ~= nil
end

RegisterNUICallback("zUIv3:webapp:radial:select", function(data, cb)
    cb({})
    if not session or type(data) ~= "table" then return end
    if ToInt(data.depth) ~= #session.stack then return end

    local index = ToInt(data.index)
    local ring = session.stack[#session.stack]
    local item = index and ring.items[index]
    if not item or item.disabled then return end

    local current = session
    local payload = {
        uid = current.radial.uid,
        label = item.label,
        index = index,
        depth = #current.stack,
        path = GetPath(),
        submenu = item.type == "submenu",
    }

    if item.type == "submenu" then
        current.holding = false
        current.stack[#current.stack + 1] = { label = item.label, manager = item.manager, items = {} }
        current.stack[#current.stack].items = BuildRing(item.manager)
        UTILS.Emit("radial:select", payload)
        if session == current then SendRing("in") end
        return
    end

    if not item.keep_open then CloseSession("select") end
    UTILS.Emit("radial:select", payload)

    if item.handler then
        Citizen.CreateThread(function()
            local ok, err = pcall(item.handler, payload)
            if not ok then print(("^1[zUI] Radial item '%s' handler error: %s^7"):format(item.label, err)) end
            if item.keep_open and session == current then zUI.RefreshRadial() end
        end)
    elseif item.keep_open and session == current then
        zUI.RefreshRadial()
    end
end)

RegisterNUICallback("zUIv3:webapp:radial:back", function(data, cb)
    cb({})
    if not session then return end
    if type(data) == "table" and data.depth ~= nil and ToInt(data.depth) ~= #session.stack then return end

    if #session.stack <= 1 then
        CloseSession("back")
        return
    end

    local current = session
    local from = table.remove(current.stack)
    local parent = current.stack[#current.stack]
    parent.items = BuildRing(parent.manager)
    UTILS.Emit("radial:back", { uid = current.radial.uid, depth = #current.stack, from = from.label })
    if session == current then SendRing("out") end
end)

RegisterNUICallback("zUIv3:webapp:radial:close", function(_, cb)
    cb({})
    CloseSession("user")
end)

AddEventHandler("onClientResourceStop", function(resource)
    if resource == CACHE["resource"] then
        if session then
            SetNuiFocusKeepInput(false)
            SetNuiFocus(false, false)
        end
        return
    end

    if session and session.radial.resource == resource then
        CloseSession("resource_stop")
    end

    for uid, obj in pairs(radials_by_uid) do
        if obj.resource == resource then
            radials_by_uid[uid] = nil
            if obj.key and key_owners[obj.key] == uid then
                key_owners[obj.key] = nil
                if CACHE["key_mappings"] and CACHE["key_mappings"][obj.key] == uid then
                    CACHE["key_mappings"][obj.key] = nil
                end
            end
        end
    end
    CACHE["radials"][resource] = nil
end)
