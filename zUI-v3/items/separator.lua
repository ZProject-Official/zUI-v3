---@param title string
---@param position 'left' | 'center' | 'right' | nil
function zUI.Separator(title, position)
    assert(type(title) == "string", "zUI.Separator: 'title' must be a string.")
    assert(position == nil or position == "left" or position == "center" or position == "right", "zUI.Separator: 'position' must be 'left', 'center', 'right', or nil.")
    local environment = UTILS.GetEnvironment()
    local item = {
        type = "separator",
        title = title,
        position = position
    }

    if environment == "menu" then
        UTILS.AddMenuItem(false, item)
    elseif environment == "context" then
        UTILS.AddContextItem(false, item)
    else
        error(
            "zUI.Separator must be called inside a menu or context manager.",
            2
        )
    end
end
