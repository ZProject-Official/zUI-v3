
local BASE_REVOLUTION_MS <const> = 2200
local FEEDBACK_MS <const> = 400
local SAFETY_MARGIN_MS <const> = 3000

local DIFFICULTIES <const> = {
    easy = { areaSize = 50, speedMultiplier = 1.0 },
    medium = { areaSize = 40, speedMultiplier = 1.5 },
    hard = { areaSize = 25, speedMultiplier = 1.75 },
}

local KEYS <const> = {
    E = { control = 38, pad = "b_8" },
    F = { control = 23, pad = "b_15" },
    G = { control = 47, pad = "b_2" },
    H = { control = 74, pad = "b_3" },
    Q = { control = 44, pad = "b_9" },
    R = { control = 45, pad = "b_13" },
    X = { control = 73, pad = "b_12" },
    C = { control = 26, pad = "b_7" },
    B = { control = 29, pad = "b_6" },
    Z = { control = 20, pad = "b_1" },
    SPACE = { control = 22, pad = "b_14" },
    ENTER = { control = 191, pad = "b_12" },
    W = { control = 32 },
    A = { control = 34 },
    S = { control = 33 },
    D = { control = 35 },
    T = { control = 245 },
    Y = { control = 246 },
    U = { control = 303 },
    K = { control = 311 },
    L = { control = 182 },
    M = { control = 244 },
    N = { control = 249 },
    ["1"] = { control = 157 },
    ["2"] = { control = 158 },
    ["3"] = { control = 160 },
    ["4"] = { control = 164 },
    ["5"] = { control = 165 },
    ["6"] = { control = 159 },
    ["7"] = { control = 161 },
    ["8"] = { control = 162 },
    ["9"] = { control = 163 },
    LMB = { control = 24, pad = "b_11" },
    RMB = { control = 25, pad = "b_10" },
}

local KEY_ALIASES <const> = { SPACEBAR = "SPACE", RETURN = "ENTER", MOUSE1 = "LMB", MOUSE2 = "RMB" }

local active_check = nil
local check_sequence = 0

---@return table|nil key { id, control, label, pad }
local function ResolveKey(value, index)
    if type(value) == "table" then
        local control = value.Control or value.control
        local label = value.Label or value.label
        if math.type(control) ~= "integer" or type(label) ~= "string" or label == "" then
            error(("zUI.SkillCheck: custom key #%s needs an integer 'Control' and a string 'Label'."):format(index), 3)
        end
        return { id = label:upper(), control = control, label = label, pad = value.Pad or value.pad }
    end
    if type(value) ~= "string" then
        error(("zUI.SkillCheck: key #%s must be a string or { Control, Label }."):format(index), 3)
    end
    local name = value:upper()
    name = KEY_ALIASES[name] or name
    local key = KEYS[name]
    if not key then
        error(("zUI.SkillCheck: unsupported key '%s'. Use { Control = <index>, Label = '%s' } for custom keys."):format(value, value), 3)
    end
    return { id = name, control = key.control, label = name, pad = key.pad }
end

local function ResolveDifficulty(value, index)
    if type(value) == "string" then
        local preset = DIFFICULTIES[value:lower()]
        if not preset then
            error(("zUI.SkillCheck: unknown difficulty '%s' (round #%s). Use easy, medium, hard or a table."):format(value, index), 3)
        end
        return preset
    end
    if type(value) ~= "table" then
        error(("zUI.SkillCheck: round #%s must be a difficulty name or a table."):format(index), 3)
    end
    local area = value.areaSize or value.AreaSize
    local speed = value.speedMultiplier or value.SpeedMultiplier or 1
    if type(area) ~= "number" or area <= 0 then
        error(("zUI.SkillCheck: round #%s needs a positive 'areaSize' (degrees)."):format(index), 3)
    end
    if type(speed) ~= "number" or speed <= 0 then
        error(("zUI.SkillCheck: round #%s needs a positive 'speedMultiplier'."):format(index), 3)
    end
    return { areaSize = math.min(math.max(area, 5), 180), speedMultiplier = speed }
end

local function IsRoundsArray(difficulty)
    return type(difficulty) == "table" and difficulty[1] ~= nil
end

local function SendStop(check)
    SendNUIMessage({ action = "zUIv3:webapp:skillcheck:stop", data = { id = check.id } })
end

---@param reason "completed"|"failed"|"cancelled"|"timeout"|"resource_stop"
local function FinishCheck(success, reason)
    local check = active_check
    if not check then return end
    active_check = nil
    if reason ~= "completed" and reason ~= "failed" then SendStop(check) end
    if UTILS.DebugLog then UTILS.DebugLog("skillcheck", "finish", { id = check.id, success = success, reason = reason }) end
    UTILS.Emit("skillcheck:result", { uid = check.id, success = success, reason = reason, resource = check.resource })
    check.promise:resolve(success)
end

local function StartPolling(check)
    CreateThread(function()
        while active_check == check do
            local blocked = (UTILS.IsModalOpen and UTILS.IsModalOpen())
                or (UTILS.IsKeybindCapturing and UTILS.IsKeybindCapturing())
            for i = 1, #check.keys do
                local key = check.keys[i]
                if check.disable_controls then DisableControlAction(0, key.control, true) end
                if not blocked and (IsControlJustPressed(0, key.control) or IsDisabledControlJustPressed(0, key.control)) then
                    SendNUIMessage({ action = "zUIv3:webapp:skillcheck:press", data = { id = check.id, key = key.id } })
                    break
                end
            end
            if GetGameTimer() > check.deadline then
                FinishCheck(false, "timeout")
                break
            end
            Wait(0)
        end
    end)
end

RegisterNUICallback("zUIv3:webapp:skillcheck:round", function(data, cb)
    cb({})
    local check = active_check
    if not check or type(data) ~= "table" or data.id ~= check.id then return end
    local round = tonumber(data.round)
    if not round or round ~= check.current_round + 1 then return end
    check.current_round = round
    local success = data.success == true
    UTILS.Emit("skillcheck:round", { uid = check.id, round = round, total = #check.rounds, success = success })
    if not success then
        FinishCheck(false, "failed")
    elseif round >= #check.rounds then
        FinishCheck(true, "completed")
    end
end)

---@param difficulty string|table
---@param options table|nil { Key = string|string[]|table, Theme = string, Title = string, Label = string, DisableControls = boolean }
---@return boolean success
function zUI.SkillCheck(difficulty, options)
    assert(type(difficulty) == "string" or type(difficulty) == "table", "zUI.SkillCheck: 'difficulty' must be a string, a table or an array of those.")
    assert(options == nil or type(options) == "table", "zUI.SkillCheck: 'options' must be a table or nil.")
    options = options or {}

    if UTILS.ClosingAll then return false end
    if active_check then
        if UTILS.DebugLog then UTILS.DebugLog("skillcheck", "refused: a skill check is already active", { id = active_check.id }) end
        return false
    end

    local raw_rounds = IsRoundsArray(difficulty) and difficulty or { difficulty }
    local raw_keys = options.Key or options.key or "E"
    if type(raw_keys) == "string" or (type(raw_keys) == "table" and raw_keys[1] == nil) then raw_keys = { raw_keys } end
    assert(#raw_keys > 0, "zUI.SkillCheck: 'Key' must not be an empty array.")

    local keys = {}
    for i = 1, #raw_keys do keys[i] = ResolveKey(raw_keys[i], i) end

    local theme_name = options.Theme or options.theme or CONFIG.default_theme
    local theme = zUI.GetTheme(theme_name)
    if not theme.skillcheck then
        return error(("zUI.SkillCheck: theme '%s' does not define a skillcheck theme."):format(theme_name), 2)
    end

    local using_keyboard = IsUsingKeyboard(0)
    local rounds, total_ms = {}, 0
    for i = 1, #raw_rounds do
        local preset = ResolveDifficulty(raw_rounds[i], i)
        local key = keys[math.random(#keys)]
        local duration = math.floor(BASE_REVOLUTION_MS / preset.speedMultiplier)
        total_ms += duration + FEEDBACK_MS
        rounds[i] = {
            area_size = preset.areaSize,
            duration = duration,
            key = key.id,
            label = (not using_keyboard and key.pad) or key.label,
        }
    end

    local resource = GetInvokingResource() or GetCurrentResourceName()
    check_sequence += 1
    local check = {
        id = ("zUI.SkillCheckIdentifier@%s#%s"):format(resource, check_sequence),
        resource = resource,
        promise = promise.new(),
        rounds = rounds,
        keys = keys,
        current_round = 0,
        disable_controls = options.DisableControls ~= false and options.disable_controls ~= false,
        deadline = GetGameTimer() + total_ms + SAFETY_MARGIN_MS,
    }
    active_check = check

    SendNUIMessage({
        action = "zUIv3:webapp:skillcheck:start",
        data = {
            id = check.id,
            rounds = rounds,
            title = options.Title or options.title,
            label = options.Label or options.label,
            theme = theme.skillcheck,
        },
    })
    UTILS.Emit("skillcheck:start", { uid = check.id, rounds = #rounds, resource = resource })
    StartPolling(check)

    return Citizen.Await(check.promise)
end

---@return boolean cancelled
function zUI.CancelSkillCheck()
    if not active_check then return false end
    FinishCheck(false, "cancelled")
    return true
end

---@return boolean
function zUI.IsSkillCheckActive()
    return active_check ~= nil
end

function UTILS.CancelSkillCheck()
    if active_check then FinishCheck(false, "cancelled") end
end

AddEventHandler("onClientResourceStop", function(resource)
    if resource == CACHE["resource"] then return end
    if active_check and active_check.resource == resource then
        FinishCheck(false, "resource_stop")
    end
end)
