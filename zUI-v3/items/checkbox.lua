---@param title string
---@param description string | nil
---@param state boolean
---@param properties table | nil
---@param handler fun(onSelected: boolean, onHovered: boolean) | nil
function zUI.Checkbox(title, description, state, properties, handler)
    assert(type(title) == "string", "zUI.Checkbox: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.Checkbox: 'description' must be a string or nil.")
    assert(type(state) == "boolean", "zUI.Checkbox: 'state' must be a boolean.")
    assert(properties == nil or type(properties) == "table", "zUI.Checkbox: 'properties' must be a table or nil.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.Checkbox: 'handler' must be a function or nil.")
    local environment = UTILS.GetEnvironment()
    local item = {
        type = "checkbox",
        title = title,
        description = description,
        state = state,
        properties = properties,
        handler = handler,
    }
    if environment == "menu" then
        UTILS.AddMenuItem(true, item)
    elseif environment == "context" then
        UTILS.AddContextItem(true, item)
    else
        error(
            "zUI.Checkbox must be called inside a menu or context manager.",
            2
        )
    end
end
