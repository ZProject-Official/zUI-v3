---@param colors string[] | nil
function zUI.Line(colors)
    assert(colors == nil or type(colors) == "table", "zUI.Line: 'colors' must be an array or nil.")
    local environment = UTILS.GetEnvironment()
    local item = {
        type = "line",
        colors = colors,
    }
    if environment == "menu" then
        UTILS.AddMenuItem(false, item)
    elseif environment == "context" then
        UTILS.AddContextItem(false, item)
    else
        error(
            "zUI.Line must be called inside a menu or context manager.",
            2
        )
    end
end
