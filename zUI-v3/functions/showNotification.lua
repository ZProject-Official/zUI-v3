local notification_sequence = 0
local notification_types = { info = true, success = true, warning = true, error = true }

local function ValidateOptionalString(value, name)
    assert(value == nil or type(value) == "string", "zUI.ShowNotification: '" .. name .. "' must be a string or nil.")
end

---@param title string
---@param message string
---@param options table|nil Supports id, type, icon, banner, image, duration, theme (name), styles.
---@return string id Use the same id to replace a notification, or HideNotification(id) to remove it.
function zUI.ShowNotification(title, message, options)
    assert(type(title) == "string", "zUI.ShowNotification: 'title' must be a string.")
    assert(type(message) == "string", "zUI.ShowNotification: 'message' must be a string.")
    assert(options == nil or type(options) == "table", "zUI.ShowNotification: 'options' must be a table or nil.")
    options = options or {}
    ValidateOptionalString(options.id, "options.id")
    ValidateOptionalString(options.icon, "options.icon")
    ValidateOptionalString(options.banner, "options.banner")
    ValidateOptionalString(options.image, "options.image")
    ValidateOptionalString(options.theme, "options.theme")
    assert(options.id == nil or options.id ~= "", "zUI.ShowNotification: 'options.id' must not be empty.")
    assert(options.styles == nil or type(options.styles) == "table", "zUI.ShowNotification: 'options.styles' must be a table or nil.")
    assert(options.duration == nil or (type(options.duration) == "number" and options.duration >= 0 and options.duration < math.huge),
        "zUI.ShowNotification: 'options.duration' must be a finite non-negative number or nil.")
    local notification_type = options.type
    assert(notification_type == nil or type(notification_type) == "table" or
        (type(notification_type) == "string" and notification_types[notification_type]),
        "zUI.ShowNotification: 'options.type' must be info, success, warning, error, a badge table, or nil.")
    if type(notification_type) == "table" then
        ValidateOptionalString(notification_type.content, "options.type.content")
        ValidateOptionalString(notification_type.color, "options.type.color")
    end

    local selected_theme = zUI.GetTheme(options.theme or CONFIG.default_theme)
    local theme = {}
    for key, value in pairs(selected_theme.notifications or {}) do theme[key] = value end
    for key, value in pairs(options.styles or {}) do
        if type(value) == "table" and type(theme[key]) == "table" then
            local merged = {}
            for field, current in pairs(theme[key]) do merged[field] = current end
            for field, override in pairs(value) do merged[field] = override end
            theme[key] = merged
        else
            theme[key] = value
        end
    end

    notification_sequence = notification_sequence + 1
    local id = options.id or ("zUI.Notification@%s#%s"):format(CACHE["resource"], notification_sequence)
    SendNUIMessage({
        action = "zUIv3:webapp:notifications:show",
        data = {
            id = id,
            title = title,
            description = message,
            type = notification_type,
            icon = options.icon,
            banner = options.banner,
            image = options.image,
            duration = options.duration,
            theme = theme,
            theme_overrides = options.styles,
        }
    })
    return id
end

---@param title string
---@param message string
---@param notification_type table|string|nil
---@param icon string|nil
---@param banner string|nil
---@param time number|string|nil Duration in milliseconds. 0 keeps the notification visible.
---@return string
function zUI.SendNotification(title, message, notification_type, icon, banner, time)
    local duration = time ~= nil and tonumber(time) or nil
    assert(time == nil or duration ~= nil, "zUI.SendNotification: 'time' must be a number or numeric string.")
    return zUI.ShowNotification(title, message, {
        type = notification_type, icon = icon, banner = banner, duration = duration,
    })
end

---@param id string
function zUI.HideNotification(id)
    assert(type(id) == "string" and id ~= "", "zUI.HideNotification: 'id' must be a non-empty string.")
    SendNUIMessage({ action = "zUIv3:webapp:notifications:hide", data = { id = id } })
end

function zUI.ClearNotifications()
    SendNUIMessage({ action = "zUIv3:webapp:notifications:clear" })
end
