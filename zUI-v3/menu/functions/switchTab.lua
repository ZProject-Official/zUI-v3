function zUI.SwitchTab(menu_uid, target_tab)
    assert(type(menu_uid) == "string", "zUI.SwitchTab: 'menu_uid' must be a menu UID.")
    assert(type(target_tab) == "number" and target_tab % 1 == 0, "zUI.SwitchTab: 'target_tab' must be an integer.")
    local resource = UTILS.GetResourceFromUid(menu_uid)

    if not resource then
        error(("zUI.SwitchTab: The menu UID '%s' is invalid."):format(tostring(menu_uid)), 2)
    end

    local resource_menus = CACHE["menus"][resource]
    local menu = resource_menus and resource_menus[menu_uid]

    if not menu then
        error(("zUI.SwitchTab: The menu '%s' does not exist."):format(menu_uid), 2)
    end

    local tab_count = #menu.items_managers
    if tab_count == 0 then
        error(("zUI.SwitchTab: The menu '%s' has no tabs configured."):format(menu_uid), 2)
    end

    if target_tab < 1 or target_tab > tab_count then
        error(
            string.format(
                "zUI.SwitchTab: Cannot switch menu '%s' to tab #%d; expected a tab between 1 and %d.",
                menu_uid,
                target_tab,
                tab_count
            ),
            2
        )
    end

    menu.current_tab = target_tab
    zUI.SetVisible(menu_uid, true)
end
