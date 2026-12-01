local config <const> = {
    default_theme = "default",
    locale = "fr",
    debug = false,
    edit_mode = {
        -- Return false to prevent this player from opening the edit mode.
        -- zUI.SetEditModeCondition(fn) does the same from another resource.
        can_open = function()
            return true
        end,
    },
}

_ENV.CONFIG = config
