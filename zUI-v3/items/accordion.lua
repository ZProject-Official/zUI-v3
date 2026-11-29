---@param title string
---@param description string | nil
---@param properties table | nil
---@param manager fun()
function zUI.Accordion(title, description, properties, manager)
    assert(type(title) == "string", "zUI.Accordion: 'title' must be a string.")
    assert(description == nil or type(description) == "string",
        "zUI.Accordion: 'description' must be a string or nil.")
    assert(properties == nil or type(properties) == "table",
        "zUI.Accordion: 'properties' must be a table or nil.")
    assert(UTILS.IsCallable(manager), "zUI.Accordion: 'manager' must be a function.")

    local item = {
        type = "accordion",
        title = title,
        description = description,
        properties = properties or {},
        manager = manager,
    }
    local environment = UTILS.GetEnvironment()

    if environment == "menu" then
        UTILS.AddMenuItem(true, item)
    elseif environment == "context" then
        UTILS.AddContextItem(true, item)
    else
        error("zUI.Accordion must be called inside a menu or context manager.", 2)
    end
end
