---@param title string
---@param description string | nil
---@param colors string[]
---@param index number
---@param properties table | nil
---@param handler fun(onSelected: boolean, onHovered: boolean, onListChange: boolean, index: number) | nil
function zUI.ColorList(title, description, colors, index, properties, handler)
    assert(type(title) == "string", "zUI.ColorList: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.ColorList: 'description' must be a string or nil.")
    assert(type(colors) == "table" and #colors > 0, "zUI.ColorList: 'colors' must be a non-empty array.")
    assert(type(index) == "number" and index % 1 == 0 and index >= 1 and index <= #colors, "zUI.ColorList: 'index' must reference an existing color.")
    assert(properties == nil or type(properties) == "table", "zUI.ColorList: 'properties' must be a table or nil.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.ColorList: 'handler' must be a function or nil.")
    UTILS.AddMenuItem(true, {
        type = "colorlist",
        title = title,
        description = description,
        colors = colors,
        index = index,
        properties = properties,
        handler = handler
    })
end
