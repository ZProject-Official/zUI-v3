local listeners = {}
local listeners_by_id = {}
local listener_sequence = 0

---@class zUIEventListener
---@field id string
---@field event string
---@field handler function
---@field target string|nil Only called when payload.uid == target.
---@field once boolean
---@field resource string|nil

local function RemoveListener(listener)
    listeners_by_id[listener.id] = nil
    local bucket = listeners[listener.event]
    if not bucket then return end
    for i = #bucket, 1, -1 do
        if bucket[i] == listener then
            table.remove(bucket, i)
            break
        end
    end
    if #bucket == 0 then listeners[listener.event] = nil end
end

---@return string listener_id
function UTILS.AddEventListener(event, handler, target, once, resource)
    listener_sequence += 1
    local listener = {
        id = ("zUI.Listener#%s"):format(listener_sequence),
        event = event,
        handler = handler,
        target = target,
        once = once == true,
        resource = resource,
    }
    listeners[event] = listeners[event] or {}
    listeners[event][#listeners[event] + 1] = listener
    listeners_by_id[listener.id] = listener
    return listener.id
end

function UTILS.RemoveEventListener(id)
    local listener = listeners_by_id[id]
    if listener then RemoveListener(listener) end
end

---@param event string
---@param payload table|nil
function UTILS.Emit(event, payload)
    payload = payload or {}
    payload.event = event
    if UTILS.DebugLog then UTILS.DebugLog("event", event, payload) end

    for _, name in ipairs({ event, "*" }) do
        local bucket = listeners[name]
        if bucket then
            local snapshot = table.move(bucket, 1, #bucket, 1, {})
            for i = 1, #snapshot do
                local listener = snapshot[i]
                if listeners_by_id[listener.id] and (listener.target == nil or listener.target == payload.uid) then
                    if listener.once then RemoveListener(listener) end
                    local ok, err = pcall(listener.handler, payload)
                    if not ok then
                        print(("^1[zUI] '%s' listener error: %s^7"):format(event, err))
                    end
                end
            end
        end
    end
end

---@param event string Event name, or "*" for every event.
---@param handler fun(payload: table)
---@param target string|nil Optional UID: only events whose payload.uid matches are delivered.
---@return string listener_id
function zUI.On(event, handler, target)
    assert(type(event) == "string" and event ~= "", "zUI.On: 'event' must be a non-empty string.")
    assert(UTILS.IsCallable(handler), "zUI.On: 'handler' must be a function.")
    assert(target == nil or type(target) == "string", "zUI.On: 'target' must be a UID or nil.")
    return UTILS.AddEventListener(event, handler, target, false, GetInvokingResource())
end

---@param event string
---@param handler fun(payload: table)
---@param target string|nil
---@return string listener_id
function zUI.Once(event, handler, target)
    assert(type(event) == "string" and event ~= "", "zUI.Once: 'event' must be a non-empty string.")
    assert(UTILS.IsCallable(handler), "zUI.Once: 'handler' must be a function.")
    assert(target == nil or type(target) == "string", "zUI.Once: 'target' must be a UID or nil.")
    return UTILS.AddEventListener(event, handler, target, true, GetInvokingResource())
end

---@param listener_id string
function zUI.Off(listener_id)
    assert(type(listener_id) == "string", "zUI.Off: 'listener_id' must be a listener id.")
    UTILS.RemoveEventListener(listener_id)
end

AddEventHandler("onClientResourceStop", function(resource)
    if resource == CACHE["resource"] then return end
    for _, listener in pairs(listeners_by_id) do
        if listener.resource == resource then RemoveListener(listener) end
    end
end)
