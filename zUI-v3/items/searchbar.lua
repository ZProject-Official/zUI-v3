---@param description string | nil
---@param value string
---@param placeholder string
---@param handler fun(onSelected: boolean, onHovered: boolean, onChange: boolean, value: string) | nil
function zUI.SearchBar(description, value, placeholder, handler)
    assert(description == nil or type(description) == "string", "zUI.SearchBar: 'description' must be a string or nil.")
    assert(type(value) == "string", "zUI.SearchBar: 'value' must be a string.")
    assert(type(placeholder) == "string", "zUI.SearchBar: 'placeholder' must be a string.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.SearchBar: 'handler' must be a function or nil.")
    UTILS.AddMenuItem(true, {
        type = "searchbar",
        description = description,
        value = value,
        placeholder = placeholder,
        handler = handler
    })
end
