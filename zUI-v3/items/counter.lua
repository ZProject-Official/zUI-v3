---@param title string
---@param description string | nil
---@param value number
---@param min number
---@param max number
---@param step number | nil Defaults to 1.
---@param properties table | nil Supports Prefix / Suffix (e.g. Suffix = " $") and the common item properties.
---@param handler fun(onSelected: boolean, onHovered: boolean, onChange: boolean, value: number) | nil
function zUI.Counter(title, description, value, min, max, step, properties, handler)
    step = step or 1
    assert(type(title) == "string", "zUI.Counter: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.Counter: 'description' must be a string or nil.")
    assert(type(min) == "number" and type(max) == "number" and min <= max, "zUI.Counter: 'min' and 'max' must be numbers with min <= max.")
    assert(type(value) == "number" and value >= min and value <= max, "zUI.Counter: 'value' must be a number between 'min' and 'max'.")
    assert(type(step) == "number" and step > 0, "zUI.Counter: 'step' must be a positive number or nil.")
    assert(properties == nil or type(properties) == "table", "zUI.Counter: 'properties' must be a table or nil.")
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.Counter: 'handler' must be a function or nil.")
    if UTILS.GetEnvironment() ~= "menu" then
        return error("zUI.Counter must be called inside a menu manager.", 2)
    end
    UTILS.AddMenuItem(true, {
        type = "counter",
        title = title,
        description = description,
        count = value,
        min = min,
        max = max,
        step = step,
        properties = properties,
        handler = handler,
    })
end
