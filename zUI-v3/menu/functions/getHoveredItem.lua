function zUI.GetHoveredItem()
    if not UTILS.GetHoveredMenuItem then
        return nil
    end

    return UTILS.GetHoveredMenuItem()
end
