---@param title string
---@param description string |nil
---@param percentage number
---@param step number
---@param properties table | nil
---@param handler fun(onSelected: boolean, onHovered: boolean, onChange: boolean, percentage: number) | nil
function zUI.Slider(title, description, percentage, step, properties, handler)
    assert(type(title) == "string", "zUI.Slider: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.Slider: 'description' must be a string or nil.")
    assert(type(percentage) == "number" and percentage >= 0 and percentage <= 100, "zUI.Slider: 'percentage' must be a number between 0 and 100.")
    assert(type(step) == "number" and step > 0, "zUI.Slider: 'step' must be a positive number.")
    assert(properties == nil or type(properties) == "table", "zUI.Slider: 'properties' must be a table or nil.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.Slider: 'handler' must be a function or nil.")
    UTILS.AddMenuItem(true, {
        type = "slider",
        title = title,
        description = description,
        percentage = percentage,
        step = step,
        properties = properties,
        handler = handler
    })
end
