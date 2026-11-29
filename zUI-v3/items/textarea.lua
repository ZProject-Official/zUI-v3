---@param title string
---@param description string | nil
---@param value string
---@param placeholder string
---@param properties table | nil
---@param handler fun(onSelected: boolean, onHovered: boolean, onChange: boolean, value: string) | nil
function zUI.TextArea(title, description, value, placeholder, properties, handler)
    assert(type(title) == "string", "zUI.TextArea: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.TextArea: 'description' must be a string or nil.")
    assert(type(value) == "string", "zUI.TextArea: 'value' must be a string.")
    assert(type(placeholder) == "string", "zUI.TextArea: 'placeholder' must be a string.")
    assert(properties == nil or type(properties) == "table", "zUI.TextArea: 'properties' must be a table or nil.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.TextArea: 'handler' must be a function or nil.")
    UTILS.AddMenuItem(true, {
        type = "textarea",
        title = title,
        description = description,
        value = value,
        placeholder = placeholder,
        properties = properties,
        handler = handler
    })
end
