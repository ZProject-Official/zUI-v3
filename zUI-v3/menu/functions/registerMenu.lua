CACHE["key_mappings"] = {}

function UTILS.RegisterMenu(menu, resource, key, mapping)
    if CACHE["key_mappings"][key] ~= nil and CACHE["key_mappings"][key] ~= menu then
        error(("zUI.CreateMenu: menu '%s' cannot be created because key '%s' is already assigned."):format(menu,
            key))
        return
    end
    local command = ("zUI.Key@%s"):format(key)
    RegisterCommand(command, function()
        if UTILS.IsKeybindCapturing and UTILS.IsKeybindCapturing() then return end
        if not (CACHE["menus"][resource] and CACHE["menus"][resource][menu]) then
            error(("zUI.CreateMenu: menu '%s' does not exist."):format(menu))
            return
        end
        zUI.SetVisible(menu, not zUI.IsVisible(menu, resource), resource)
    end, false)
    RegisterKeyMapping(command, mapping, "keyboard", key)
    CACHE["key_mappings"][key] = menu
end
