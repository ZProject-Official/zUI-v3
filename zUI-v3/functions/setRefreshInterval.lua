---@param uid string
---@param interval number | false
function zUI.SetRefreshInterval(uid, interval)
    assert(type(uid) == "string", "zUI.SetRefreshInterval: 'uid' must be a menu or context UID.")
    assert(
        interval == false or (type(interval) == "number" and interval >= 50),
        "zUI.SetRefreshInterval: 'interval' must be false or a number greater than or equal to 50 ms."
    )

    local resource = UTILS.GetResourceFromUid(uid)
    local menu = resource
        and CACHE["menus"]
        and CACHE["menus"][resource]
        and CACHE["menus"][resource][uid]

    if menu then
        menu.refresh_interval = interval
        return
    end

    local context = CACHE["contexts_by_uid"] and CACHE["contexts_by_uid"][uid]

    if context then
        context.refresh_interval = interval
        return
    end

    return error(
        ("zUI.SetRefreshInterval: the UID '%s' does not exist."):format(tostring(uid)),
        2
    )
end
