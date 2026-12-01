CACHE = {}
UTILS = {}
CACHE["resource"] = GetCurrentResourceName()
zUI = {}

function UTILS.IsCallable(value)
    return type(value) == "function"
        or (type(value) == "table" and value["__cfx_functionReference"] ~= nil)
end

exports("getObject", function()
    return zUI
end)

RegisterNUICallback("zUIv3:webapp:ready", function(_, cb)
    UTILS.SendLocale()
    cb(zUI.GetTheme(CONFIG.default_theme))
end)

RegisterNUICallback("zUIv3:webapp:set_focus", function(data, cb)
    if not (UTILS.IsKeybindCapturing and UTILS.IsKeybindCapturing())
        and not (UTILS.IsModalOpen and UTILS.IsModalOpen())
        and not (UTILS.IsRadialOpen and UTILS.IsRadialOpen()) then
        if data.state then
            SetNuiFocus(true, true)
            SetNuiFocusKeepInput(false)
        else
            UTILS.RestoreMenuFocus()
        end
    end
    cb("ok")
end)

RegisterCommand("zUI.SetEditMode", function()
    if UTILS.IsKeybindCapturing and UTILS.IsKeybindCapturing() then return end
    if not UTILS.CanOpenEditMode() then return end
    SendNUIMessage({
        action = "zUIv3:webapp:show_edit_mode",
    })
    SetNuiFocus(true, true)
end, false)

RegisterKeyMapping("zUI.SetEditMode", "Enable/Disable edit mode", "keyboard", "F7")

RegisterCommand("zUI.ClearLocalStorage", function()
    zUI.ClearLocalStorage()
end, false)
