---@param title string
---@param description string | nil
---@param properties table | nil
---@param handler fun(onSelected: boolean, onHovered: boolean) | nil
---@param submenu string | nil
function zUI.Button(title, description, properties, handler, submenu)
    assert(type(title) == "string", "zUI.Button: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.Button: 'description' must be a string or nil.")
    assert(properties == nil or type(properties) == "table", "zUI.Button: 'properties' must be a table or nil.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.Button: 'handler' must be a function or nil.")
    assert(submenu == nil or type(submenu) == "string", "zUI.Button: 'submenu' must be a menu UID or nil.")
    local environment = UTILS.GetEnvironment()

    if environment == "context" and submenu ~= nil then
        return error(
            "zUI.Button: the 'submenu' parameter is not supported inside a context menu.",
            2
        )
    end

    local item = {
        type = "button",
        title = title,
        description = description,
        properties = properties or {},
        handler = handler,
        submenu = submenu,
    }

    if environment == "menu" then
        UTILS.AddMenuItem(true, item)
    elseif environment == "context" then
        UTILS.AddContextItem(true, item)
    else
        error(
            "zUI.Button must be called inside a menu or context manager.",
            2
        )
    end
end
