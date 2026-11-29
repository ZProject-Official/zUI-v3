local function NormalizeItem(fn_name, label, icon, properties)
    assert(type(label) == "string", ("%s: 'label' must be a string."):format(fn_name))
    assert(icon == nil or type(icon) == "string", ("%s: 'icon' must be a string or nil."):format(fn_name))
    assert(properties == nil or type(properties) == "table", ("%s: 'properties' must be a table or nil."):format(fn_name))
    properties = properties or {}
    assert(properties.IsDisabled == nil or type(properties.IsDisabled) == "boolean", ("%s: 'properties.IsDisabled' must be a boolean or nil."):format(fn_name))
    assert(properties.Color == nil or type(properties.Color) == "string", ("%s: 'properties.Color' must be a string or nil."):format(fn_name))
    assert(properties.Description == nil or type(properties.Description) == "string", ("%s: 'properties.Description' must be a string or nil."):format(fn_name))
    assert(properties.KeepOpen == nil or type(properties.KeepOpen) == "boolean", ("%s: 'properties.KeepOpen' must be a boolean or nil."):format(fn_name))

    return {
        label = label,
        icon = icon,
        description = properties.Description,
        color = properties.Color,
        disabled = properties.IsDisabled == true,
        keep_open = properties.KeepOpen == true,
    }
end

---@param label string
---@param icon string | nil react-icons name (shared/itemBadge registry) or image URL
---@param properties table | nil { IsDisabled, Color, Description, KeepOpen }
---@param handler fun(payload: table) | nil
function zUI.RadialItem(label, icon, properties, handler)
    assert(handler == nil or UTILS.IsCallable(handler), "zUI.RadialItem: 'handler' must be a function or nil.")
    local item = NormalizeItem("zUI.RadialItem", label, icon, properties)
    item.type = "item"
    item.handler = handler
    UTILS.AddRadialItem("zUI.RadialItem", item)
end

---@param label string
---@param icon string | nil
---@param properties table | nil { IsDisabled, Color, Description }
---@param manager fun() Builds the nested ring; re-run each time the ring is shown.
function zUI.RadialSubmenu(label, icon, properties, manager)
    assert(UTILS.IsCallable(manager), "zUI.RadialSubmenu: 'manager' must be a function.")
    local item = NormalizeItem("zUI.RadialSubmenu", label, icon, properties)
    item.type = "submenu"
    item.manager = manager
    item.keep_open = true
    UTILS.AddRadialItem("zUI.RadialSubmenu", item)
end
