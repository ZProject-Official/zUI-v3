function zUI.CloseAll()
    if UTILS.ClosingAll then return end
    UTILS.ClosingAll = true

    UTILS.CancelKeybindCapture()
    UTILS.CancelAllModals()
    UTILS.CloseContextMenu()
    if UTILS.CloseRadial then UTILS.CloseRadial() end
    if UTILS.CancelSkillCheck then UTILS.CancelSkillCheck() end
    if UTILS.HideAllInteractions then UTILS.HideAllInteractions() end
    UTILS.ResetMenuInteractions()

    local open_menus = {}
    for _, resource_menus in pairs(CACHE["menus"]) do
        for _, menu in pairs(resource_menus) do
            if type(menu) == "table" and (menu.visible or menu.uid == zUI.CurrentMenu) then
                open_menus[#open_menus + 1] = menu.uid
            end
        end
    end

    for _, uid in ipairs(open_menus) do
        local success, err = pcall(zUI.SetVisible, uid, false)
        if not success then
            local resource = UTILS.GetResourceFromUid(uid)
            local menu = CACHE["menus"][resource] and CACHE["menus"][resource][uid]
            if menu then menu.visible = false end
            print(("^1[zUI] CloseAll: %s^7"):format(err))
        end
    end

    zUI.CurrentMenu = nil
    SendNUIMessage({ action = "zUIv3:webapp:menu:hide" })
    SetNuiFocus(false, false)
    SetNuiFocusKeepInput(false)
    UTILS.ClosingAll = false
end
