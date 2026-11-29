---@param menu string
---@param handler fun(payload: table) | nil nil removes the handler.
function zUI.SetOpenHandler(menu, handler)
    assert(type(menu) == "string", "zUI.SetOpenHandler: 'menu' must be a menu UID.")
    local is_handler = UTILS.IsCallable(handler)
    assert(handler == nil or is_handler, "zUI.SetOpenHandler: 'handler' must be a function or nil.")

    local resource = UTILS.GetResourceFromUid(menu)
    local obj_menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][menu]

    if not obj_menu then
        return error(("zUI.SetOpenHandler: The '%s' menu doesn't exist."):format(tostring(menu)), 2)
    end

    if obj_menu.open_listener then
        UTILS.RemoveEventListener(obj_menu.open_listener)
        obj_menu.open_listener = nil
    end
    if handler then
        obj_menu.open_listener = UTILS.AddEventListener("menu:open", handler, menu, false, resource)
    end
end
