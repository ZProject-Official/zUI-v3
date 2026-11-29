function zUI.Goto(target_uid)
    assert(type(target_uid) == "string", "zUI.Goto: 'target_uid' must be a menu UID.")
    local resource = UTILS.GetResourceFromUid(target_uid)
    local target_menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][target_uid]

    if not target_menu then
        return error(("zUI.Goto: The '%s' menu doesn't exist."):format(tostring(target_uid)), 2)
    end

    zUI.SetVisible(target_uid, true)
end
