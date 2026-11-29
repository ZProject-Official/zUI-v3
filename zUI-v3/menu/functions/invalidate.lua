function zUI.Invalidate(menu)
    assert(type(menu) == "string", "zUI.Invalidate: 'menu' must be a menu UID.")
    local resource = UTILS.GetResourceFromUid(menu)
    local obj_menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][menu]

    if not obj_menu then
        return error(("zUI.Invalidate: the menu '%s' does not exist."):format(tostring(menu)), 2)
    end

    UTILS.ResetMenuItemsSnapshot(obj_menu.uid, obj_menu.current_tab)

    if zUI.CurrentMenu == menu then
        UTILS.UpdateMenuItems(obj_menu)
    end
end
