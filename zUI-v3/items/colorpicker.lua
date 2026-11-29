---@param title string
---@param description string | nil
---@param value string #RRGGBB, or #RRGGBBAA when properties.opacity is true (00 transparent, FF opaque).
---@param properties table | nil Set opacity = true to enable the optional opacity slider.
---@param handler fun(onSelected: boolean, onHovered: boolean, onChange: boolean, value: string) | nil
function zUI.ColorPicker(title, description, value, properties, handler)
    assert(type(title) == "string", "zUI.ColorPicker: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.ColorPicker: 'description' must be a string or nil.")
    assert(type(value) == "string", "zUI.ColorPicker: 'value' must be a string.")
    assert(properties == nil or type(properties) == "table", "zUI.ColorPicker: 'properties' must be a table or nil.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.ColorPicker: 'handler' must be a function or nil.")
    UTILS.AddMenuItem(true, {
        type = "colorpicker",
        title = title,
        description = description,
        value = value,
        properties = properties,
        handler = handler
    })
end
