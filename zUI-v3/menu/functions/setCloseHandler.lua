---@param menu string
---@param handler fun(payload: table) | nil nil removes the handler.
function zUI.SetCloseHandler(menu, handler)
    assert(type(menu) == "string", "zUI.SetCloseHandler: 'menu' must be a menu UID.")
    local is_handler = UTILS.IsCallable(handler)
    assert(handler == nil or is_handler, "zUI.SetCloseHandler: 'handler' must be a function or nil.")

    local resource = UTILS.GetResourceFromUid(menu)
    local obj_menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][menu]

    if not obj_menu then
        return error(("zUI.SetCloseHandler: The '%s' menu doesn't exist."):format(tostring(menu)), 2)
    end

    if obj_menu.close_listener then
        UTILS.RemoveEventListener(obj_menu.close_listener)
        obj_menu.close_listener = nil
    end
    if handler then
        obj_menu.close_listener = UTILS.AddEventListener("menu:close", handler, menu, false, resource)
    end
end
