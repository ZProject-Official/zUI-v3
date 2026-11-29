---@param title string
---@param subtitle string | nil
---@param theme string | nil
---@param infos table
---@param duration number | nil Duration in milliseconds. Use 0 to keep the box visible.
function zUI.ShowInfoBox(title, subtitle, theme, infos, duration)
    assert(type(title) == "string", "zUI.ShowInfoBox: 'title' must be a string.")
    assert(subtitle == nil or type(subtitle) == "string", "zUI.ShowInfoBox: 'subtitle' must be a string or nil.")
    assert(theme == nil or type(theme) == "string", "zUI.ShowInfoBox: 'theme' must be a string or nil.")
    assert(type(infos) == "table", "zUI.ShowInfoBox: 'infos' must be a table.")
    assert(duration == nil or (type(duration) == "number" and duration >= 0), "zUI.ShowInfoBox: 'duration' must be a non-negative number or nil.")

    local selected_theme = zUI.GetTheme(theme or CONFIG.default_theme)

    SendNUIMessage({
        action = "zUIv3:webapp:info:show",
        data = {
            title = title,
            subtitle = subtitle or "",
            theme = selected_theme.info,
            infos = infos,
            duration = duration or 500,
        }
    })
end

function zUI.HideInfoBox()
    SendNUIMessage({
        action = "zUIv3:webapp:info:hide",
    })
end
