local mouse_active = false

local function GetMenu(uid)
    local resource = UTILS.GetResourceFromUid(uid)
    return resource and CACHE["menus"][resource] and CACHE["menus"][resource][uid] or nil
end

function UTILS.IsMouseNavigationEnabled(obj_menu)
    local current = obj_menu
    while current do
        if current.mouse ~= nil then return current.mouse end
        current = current.parent and GetMenu(current.parent) or nil
    end
    return false
end

function UTILS.IsMenuMouseActive()
    return mouse_active
end

function UTILS.ApplyMenuMouse(obj_menu)
    local wanted = obj_menu ~= nil and UTILS.IsMouseNavigationEnabled(obj_menu)
    if wanted == mouse_active then return end
    mouse_active = wanted
    if (UTILS.IsModalOpen and UTILS.IsModalOpen()) or UTILS.IsKeybindCapturing() then return end
    SetNuiFocus(wanted, wanted)
    SetNuiFocusKeepInput(wanted)
end

function UTILS.RestoreMenuFocus()
    SetNuiFocus(mouse_active, mouse_active)
    SetNuiFocusKeepInput(mouse_active)
end

---@param menu string
---@param state boolean|nil nil = inherit from the parent menu.
function zUI.SetMouseNavigation(menu, state)
    assert(type(menu) == "string", "zUI.SetMouseNavigation: 'menu' must be a menu UID.")
    assert(state == nil or type(state) == "boolean", "zUI.SetMouseNavigation: 'state' must be a boolean or nil.")
    local obj_menu = GetMenu(menu)
    if not obj_menu then
        return error(("zUI.SetMouseNavigation: The '%s' menu doesn't exist."):format(tostring(menu)), 2)
    end
    obj_menu.mouse = state
    if zUI.CurrentMenu then
        local current = GetMenu(zUI.CurrentMenu)
        if current and current.visible then
            UTILS.ApplyMenuMouse(current)
            SendNUIMessage({
                action = "zUIv3:webapp:menu:update_metadata",
                data = { uid = current.uid, mouse = UTILS.IsMouseNavigationEnabled(current) },
            })
        end
    end
end

function UTILS.GetMenuBreadcrumb(obj_menu)
    local chain = {}
    local current = obj_menu
    local guard = 0
    while current and guard < 32 do
        table.insert(chain, 1, current.title or "")
        current = current.parent and GetMenu(current.parent) or nil
        guard += 1
    end
    return chain
end
