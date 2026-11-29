---@param title string
---@param description string | nil
---@param link string
---@param properties table | nil
---@param handler fun(onSelected: boolean, onHovered: boolean) | nil
function zUI.LinkButton(title, description, link, properties, handler)
    assert(type(title) == "string", "zUI.LinkButton: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.LinkButton: 'description' must be a string or nil.")
    assert(type(link) == "string" and link ~= "", "zUI.LinkButton: 'link' must be a non-empty string.")
    assert(properties == nil or type(properties) == "table", "zUI.LinkButton: 'properties' must be a table or nil.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.LinkButton: 'handler' must be a function or nil.")
    UTILS.AddMenuItem(true, {
        type = "linkbutton",
        title = title,
        description = description,
        link = link,
        properties = properties,
        handler = handler
    })
end
