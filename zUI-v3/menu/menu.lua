zUI.CurrentMenu = nil

---@param title string | nil
---@param subtitle string | nil
---@param description string | nil
---@param theme string | nil
---@param banner string | nil
---@param key string | nil
---@param mapping string | nil
---@return string
function zUI.CreateMenu(title, subtitle, description, theme, banner, key, mapping)
    assert(title == nil or type(title) == "string", "zUI.CreateMenu: 'title' must be a string or nil.")
    assert(subtitle == nil or type(subtitle) == "string", "zUI.CreateMenu: 'subtitle' must be a string or nil.")
    assert(description == nil or type(description) == "string", "zUI.CreateMenu: 'description' must be a string or nil.")
    assert(theme == nil or type(theme) == "string", "zUI.CreateMenu: 'theme' must be a string or nil.")
    assert(banner == nil or type(banner) == "string", "zUI.CreateMenu: 'banner' must be a string or nil.")
    assert(key == nil or type(key) == "string", "zUI.CreateMenu: 'key' must be a string or nil.")
    assert(mapping == nil or type(mapping) == "string", "zUI.CreateMenu: 'mapping' must be a string or nil.")
    assert((key == nil) == (mapping == nil), "zUI.CreateMenu: 'key' and 'mapping' must be provided together.")
    local resource = GetInvokingResource()
    CACHE["menus"][resource] = CACHE["menus"][resource] or {}
    CACHE["menus"][resource].count = CACHE["menus"][resource].count or 0
    CACHE["menus"][resource].count += 1
    local self = {}
    self.uid = ("zUI.MenuIdentifier@%s#%s"):format(resource, CACHE["menus"][resource].count)
    self.title = title
    self.subtitle = subtitle
    self.description = description
    if theme then
        self.theme = zUI.GetTheme(theme).menu
    else
        self.theme = zUI.GetTheme(CONFIG.default_theme).menu
    end
    self.banner = banner
    self.key = key
    self.mapping = mapping
    self.items_managers = {}
    self.current_tab = 1
    self.visible = false
    self.closable = true
    self.refresh_interval = 750
    if key and mapping then
        UTILS.RegisterMenu(self.uid, resource, key, mapping)
    end
    CACHE["menus"][resource][self.uid] = self
    return self.uid
end

---@param parent string
---@param title string | nil
---@param subtitle string | nil
---@param description string | nil
---@param theme string | nil
---@param banner string | nil
---@return string
function zUI.CreateSubMenu(parent, title, subtitle, description, theme, banner)
    assert(type(parent) == "string", "zUI.CreateSubMenu: 'parent' must be a menu UID.")
    assert(title == nil or type(title) == "string", "zUI.CreateSubMenu: 'title' must be a string or nil.")
    assert(subtitle == nil or type(subtitle) == "string", "zUI.CreateSubMenu: 'subtitle' must be a string or nil.")
    assert(description == nil or type(description) == "string", "zUI.CreateSubMenu: 'description' must be a string or nil.")
    assert(theme == nil or type(theme) == "string", "zUI.CreateSubMenu: 'theme' must be a string or nil.")
    assert(banner == nil or type(banner) == "string", "zUI.CreateSubMenu: 'banner' must be a string or nil.")
    local resource = GetInvokingResource()
    assert(CACHE["menus"][resource] and CACHE["menus"][resource][parent], ("zUI.CreateSubMenu: parent menu '%s' does not exist."):format(parent))
    CACHE["menus"][resource] = CACHE["menus"][resource] or {}
    CACHE["menus"][resource].count = CACHE["menus"][resource].count or 0
    CACHE["menus"][resource].count += 1
    local self = {}
    self.uid = ("zUI.SubMenuIdentifier@%s#%s"):format(resource, CACHE["menus"][resource].count)
    self.parent = parent
    self.title = title
    self.subtitle = subtitle
    self.description = description
    if theme then
        self.theme = zUI.GetTheme(theme).menu
    else
        self.theme = CACHE["menus"][resource][parent].theme
    end
    -- Like the theme, the banner comes from the parent menu when none is given.
    self.banner = banner or CACHE["menus"][resource][parent].banner
    self.items_managers = {}
    self.current_tab = 1
    self.visible = false
    self.closable = true
    self.refresh_interval = 750
    CACHE["menus"][resource][self.uid] = self
    return self.uid
end

---@param menu string
---@vararg fun()
function zUI.SetItems(menu, ...)
    assert(type(menu) == "string", "zUI.SetItems: 'menu' must be a menu UID.")
    local resource = GetInvokingResource()
    local obj_menu = CACHE["menus"][resource] and CACHE["menus"][resource][menu]

    if obj_menu then
        local tabs = { ... }
        for i = 1, #tabs do
            local tab = tabs[i]
            assert(UTILS.IsCallable(tab), ("zUI.SetItems: tab #%s must be a function."):format(i))
        end
        obj_menu.items_managers = tabs
    else
        error(("zUI.SetItems: menu '%s' does not exist."):format(menu), 2)
    end
end

---@param menu string
---@param state boolean
function zUI.SetVisible(menu, state)
    assert(type(menu) == "string", "zUI.SetVisible: 'menu' must be a menu UID.")
    assert(type(state) == "boolean", "zUI.SetVisible: 'state' must be a boolean.")
    local resource = UTILS.GetResourceFromUid(menu)
    local obj_menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][menu]

    if not obj_menu then
        return error(("zUI.SetVisible: The '%s' menu doesn't exist."):format(tostring(menu)), 2)
    end

    if state and UTILS.ClosingAll then return end

    if state then
        local is_already_open = zUI.CurrentMenu == menu and obj_menu.visible

        if zUI.CurrentMenu and zUI.CurrentMenu ~= menu then
            local previous_resource = UTILS.GetResourceFromUid(zUI.CurrentMenu)
            local previous_menu = previous_resource
                and CACHE["menus"][previous_resource]
                and CACHE["menus"][previous_resource][zUI.CurrentMenu]

            if previous_menu then
                previous_menu.visible = false
                UTILS.Emit("menu:close", { uid = previous_menu.uid, next = menu })
            end
        end

        if not is_already_open then
            UTILS.Emit("menu:open", { uid = menu, parent = obj_menu.parent })
        end
        zUI.CurrentMenu = menu
        UTILS.ResetMenuItemsSnapshot(obj_menu.uid, obj_menu.current_tab)
        SendNUIMessage({
            action = "zUIv3:webapp:menu:apply_theme",
            data = obj_menu.theme

        })
        SendNUIMessage({
            action = "zUIv3:webapp:menu:open",
            data = {
                uid = obj_menu.uid,
                title = obj_menu.title,
                subtitle = obj_menu.subtitle,
                description = obj_menu.description,
                banner = obj_menu.banner,
                tabs = #obj_menu.items_managers,
                current_tab = obj_menu.current_tab,
                breadcrumb = UTILS.GetMenuBreadcrumb(obj_menu),
                mouse = UTILS.IsMouseNavigationEnabled(obj_menu),
            }
        })
        UTILS.ApplyMenuMouse(obj_menu)
        UTILS.UpdateMenuItems(obj_menu)
        UTILS.StartMenuInteractionLoop()
    else
        UTILS.Emit("menu:close", { uid = menu })
        SendNUIMessage({
            action = "zUIv3:webapp:menu:hide"
        })
        zUI.CurrentMenu = nil
        UTILS.ApplyMenuMouse(nil)
    end
    obj_menu.visible = state
end
