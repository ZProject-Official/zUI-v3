function zUI.SetDescription(menu, description)
    assert(type(menu) == "string", "zUI.SetDescription: 'menu' must be a menu UID.")
    assert(description == nil or type(description) == "string", "zUI.SetDescription: 'description' must be a string or nil.")

    local resource = UTILS.GetResourceFromUid(menu)
    local obj_menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][menu]

    if not obj_menu then
        return error(("zUI.SetDescription: The '%s' menu doesn't exist."):format(tostring(menu)), 2)
    end

    obj_menu.description = description

    if zUI.CurrentMenu == obj_menu.uid and obj_menu.visible then
        SendNUIMessage({
            action = "zUIv3:webapp:menu:update_metadata",
            data = {
                uid = obj_menu.uid,
                title = obj_menu.title,
                subtitle = obj_menu.subtitle,
                description = obj_menu.description,
            },
        })
    end
end
