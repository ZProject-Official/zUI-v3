local condition = nil

---Restricts who can open the edit mode. Overrides `CONFIG.edit_mode.can_open`.
---@param can_open function|nil Returns a truthy value when the player may open the edit mode. `nil` restores the config condition.
function zUI.SetEditModeCondition(can_open)
    assert(can_open == nil or UTILS.IsCallable(can_open), "zUI.SetEditModeCondition: 'can_open' must be a function or nil.")
    condition = can_open
end

---@return boolean
function UTILS.CanOpenEditMode()
    local can_open = condition or (CONFIG.edit_mode and CONFIG.edit_mode.can_open)
    if not can_open then return true end

    local ok, result = pcall(can_open)
    if not ok then
        print(("^1[zUI] Edit mode can_open error: %s^7"):format(result))
        return false
    end
    return result and true or false
end
