---@param title string
---@param description string | nil
---@param items string[table]
---@param index number
---@param properties table | nil
---@param handler fun(onSelected: boolean, onHovered: boolean, onListChange: boolean, index: number) | nil
function zUI.List(title, description, items, index, properties, handler)
    assert(type(title) == "string", "zUI.List: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.List: 'description' must be a string or nil.")
    assert(type(items) == "table" and #items > 0, "zUI.List: 'items' must be a non-empty array.")
    assert(type(index) == "number" and index % 1 == 0 and index >= 1 and index <= #items, "zUI.List: 'index' must reference an existing item.")
    assert(properties == nil or type(properties) == "table", "zUI.List: 'properties' must be a table or nil.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.List: 'handler' must be a function or nil.")
    UTILS.AddMenuItem(true, {
        type = "list",
        title = title,
        description = description,
        items = items,
        index = index,
        properties = properties,
        handler = handler
    })
end
