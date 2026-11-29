---@param title string
---@param description string | nil
---@param value string
---@param properties table | nil
---@param handler fun(onSelected: boolean, onHovered: boolean, onChange: boolean, value: string) | nil
function zUI.Keybind(title, description, value, properties, handler)
    assert(type(title) == "string", "zUI.Keybind: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.Keybind: 'description' must be a string or nil.")
    assert(type(value) == "string" and value ~= "", "zUI.Keybind: 'value' must be a non-empty string.")
    assert(properties == nil or type(properties) == "table", "zUI.Keybind: 'properties' must be a table or nil.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.Keybind: 'handler' must be a function or nil.")

    local environment = UTILS.GetEnvironment()
    local item = {
        type = "keybind",
        title = title,
        description = description,
        value = value,
        properties = properties or {},
        handler = handler,
    }

    if environment == "menu" then
        UTILS.AddMenuItem(true, item)
    elseif environment == "context" then
        UTILS.AddContextItem(true, item)
    else
        error("zUI.Keybind must be called inside a menu or context manager.", 2)
    end
end
