---@param title string
---@param description string | nil
---@param properties table | nil
---@param manager fun()
function zUI.Submenu(title, description, properties, manager)
    assert(type(title) == "string", "zUI.Submenu: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.Submenu: 'description' must be a string or nil.")
    assert(properties == nil or type(properties) == "table", "zUI.Submenu: 'properties' must be a table or nil.")
    assert(UTILS.IsCallable(manager), "zUI.Submenu: 'manager' must be a function.")
    local environment = UTILS.GetEnvironment()

    if environment ~= "context" then
        return error(
            "zUI.Submenu can only be called inside a context manager.",
            2
        )
    end

    local item_properties = {}

    for key, value in pairs(properties or {}) do
        item_properties[key] = value
    end

    if item_properties.RightLabel == nil then
        item_properties.RightLabel = "→"
    end

    UTILS.AddContextItem(true, {
        type = "submenu",
        title = title,
        description = description,
        properties = item_properties,
        manager = manager,
    })
end
