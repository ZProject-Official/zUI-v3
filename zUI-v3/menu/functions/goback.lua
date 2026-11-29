function zUI.Goback()
    local current_uid = zUI.CurrentMenu
    local resource = current_uid and UTILS.GetResourceFromUid(current_uid)
    local current_menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][current_uid]

    if not current_menu then
        return false
    end

    if current_menu.parent then
        zUI.Goto(current_menu.parent)
        return true
    end

    if current_menu.closable then
        zUI.SetVisible(current_uid, false)
        return true
    end

    return false
end
