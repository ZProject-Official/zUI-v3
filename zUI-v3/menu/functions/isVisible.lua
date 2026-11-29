function zUI.IsVisible(menu, _resource)
    assert(type(menu) == "string", "zUI.IsVisible: 'menu' must be a menu UID.")
    assert(_resource == nil or type(_resource) == "string", "zUI.IsVisible: '_resource' must be a resource name or nil.")
    local resource = _resource or GetInvokingResource()
    local obj_menu = CACHE["menus"][resource] and CACHE["menus"][resource][menu]

    if not obj_menu then
        return error(("zUI.IsVisible: The '%s' menu doesn't exist."):format(tostring(menu)), 2)
    end

    return obj_menu.visible
end
