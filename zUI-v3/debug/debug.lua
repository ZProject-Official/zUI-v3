local enabled = CONFIG.debug == true
local counters = { messages = 0, events = 0, builds = 0 }
local last_build = nil
local clock = os and os.clock

local NativeSendNUIMessage = SendNUIMessage
SendNUIMessage = function(message)
    counters.messages += 1
    return NativeSendNUIMessage(message)
end

local function Now()
    return clock and clock() * 1000 or GetGameTimer()
end

function UTILS.IsDebugEnabled()
    return enabled
end

local function Serialize(data)
    if type(data) ~= "table" then return tostring(data) end
    local ok, encoded = pcall(json.encode, data)
    return ok and encoded or tostring(data)
end

---@param category string e.g. "event", "menu"
---@param message string
---@param data any
function UTILS.DebugLog(category, message, data)
    if category == "event" then
        counters.events += 1
    end
    if not enabled then return end
    print(("^5[zUI:%s]^7 %s %s"):format(category, message, data ~= nil and Serialize(data) or ""))
end

function UTILS.DebugBeginBuild(menu_uid)
    if not enabled then return nil end
    local started = Now()
    return function(item_count, sent)
        counters.builds += 1
        last_build = {
            menu = menu_uid,
            ms = math.floor((Now() - started) * 100 + 0.5) / 100,
            items = item_count,
            sent = sent == true,
        }
    end
end

local function SendStats(state)
    NativeSendNUIMessage({ action = "zUIv3:webapp:debug:stats", data = state })
end

local overlay_running = false

local function StartOverlayLoop()
    if overlay_running then return end
    overlay_running = true
    Citizen.CreateThread(function()
        while enabled do
            local snapshot = counters
            counters = { messages = 0, events = 0, builds = 0 }
            SendStats({
                enabled = true,
                menu = zUI.CurrentMenu,
                build = last_build,
                messages_per_second = snapshot.messages,
                events_per_second = snapshot.events,
                builds_per_second = snapshot.builds,
                locale = zUI.GetLocale(),
                memory_kb = math.floor(collectgarbage("count")),
            })
            Wait(1000)
        end
        overlay_running = false
        SendStats({ enabled = false })
    end)
end

---@param state boolean|nil nil toggles.
function zUI.SetDebug(state)
    assert(state == nil or type(state) == "boolean", "zUI.SetDebug: 'state' must be a boolean or nil.")
    if state == nil then state = not enabled end
    if state == enabled then return end
    enabled = state
    print(("^5[zUI]^7 debug mode %s"):format(enabled and "enabled" or "disabled"))
    if enabled then StartOverlayLoop() end
end

RegisterCommand("zUI.Debug", function()
    zUI.SetDebug()
end, false)

if enabled then
    Citizen.CreateThread(function()
        Wait(2000)
        StartOverlayLoop()
    end)
end
