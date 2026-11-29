function zUI.SetIsClosable(menu, state)
    assert(type(menu) == "string", "zUI.SetIsClosable: 'menu' must be a menu UID.")
    assert(type(state) == "boolean", "zUI.SetIsClosable: 'state' must be a boolean.")

    local resource = UTILS.GetResourceFromUid(menu)
    local obj_menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][menu]

    if not obj_menu then
        return error(("zUI.SetIsClosable: The '%s' menu doesn't exist."):format(tostring(menu)), 2)
    end

    obj_menu.closable = state
end
