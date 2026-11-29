local registered = {}
local reserved = {
    UP = true, DOWN = true, LEFT = true, RIGHT = true, RETURN = true,
    BACK = true, TAB = true, DELETE = true, ESCAPE = true,
}

local function GetCommand(key)
    return ("+zUI.Shortcut@%s"):format(key)
end

local function EnsureShortcut(key)
    if registered[key] then return end
    registered[key] = true
    local command = GetCommand(key)
    RegisterCommand(command, function()
        if not zUI.CurrentMenu or UTILS.ClosingAll then return end
        if UTILS.IsKeybindCapturing() or (UTILS.IsModalOpen and UTILS.IsModalOpen()) then return end
        local uid = UTILS.FindMenuShortcutItem(key)
        if uid then
            SendNUIMessage({ action = "zUIv3:webapp:menu:shortcut", data = { uid = uid } })
        end
    end, false)
    RegisterCommand(("-zUI.Shortcut@%s"):format(key), function() end, false)
    RegisterKeyMapping(command, ("zUI shortcut (%s)"):format(key), "keyboard", key)
end

---@param key string
---@return string
function UTILS.GetShortcutLabel(key)
    assert(type(key) == "string" and UTILS.IsKeyboardKey(key),
        "zUI: item property 'Shortcut' must be a keyboard key name (A-Z, 0-9, F1-F12, ...).")
    key = key:upper()
    assert(not reserved[key], ("zUI: '%s' is a menu navigation key and cannot be used as a Shortcut."):format(key))
    EnsureShortcut(key)
    local label = GetControlInstructionalButton(0, GetHashKey(GetCommand(key)) | 0x80000000, true)
    if type(label) ~= "string" or label == "" then return key end
    return label
end
