local tbl_items_data = {}
local tbl_selectable_items = {}
local last_items_fingerprints = {}
local hovered_item_uid = nil
local hovered_item_data = nil
local current_build = nil
local current_context = nil
local current_context_arguments = {}
local current_context_argument_count = 0
local open_submenus = {}
local accordion_states = {}
local current_accordion_depth = 0
local accordion_paths = {}
local accordion_sibling_counts = {}

local function InvokeContextItemHandler(data, on_selected, on_hovered, on_change, value)
    if not data or not data.handler then
        return
    end

    if data.type == "keybind" then
        data.handler(on_selected, on_hovered, on_change == true, value)
    else
        data.handler(on_selected, on_hovered)
    end
end

function UTILS.ClearContextHoveredItem()
    if hovered_item_data then
        InvokeContextItemHandler(hovered_item_data, false, false)
    end

    hovered_item_uid = nil
    hovered_item_data = nil
end

function UTILS.ResetContextItemsSnapshot(context_uid)
    last_items_fingerprints[context_uid] = nil
end

function UTILS.ClearContextItemsSnapshots(context_uid)
    local prefix = ("%s@"):format(context_uid)

    for fingerprint_key in pairs(last_items_fingerprints) do
        if fingerprint_key:sub(1, #prefix) == prefix then
            last_items_fingerprints[fingerprint_key] = nil
        end
    end
end

function UTILS.ResetContextNavigation(context_uid)
    open_submenus = {}
    UTILS.ClearContextItemsSnapshots(context_uid)
    UTILS.ClearContextHoveredItem()

    SendNUIMessage({
        action = "zUIv3:webapp:context:submenu:reset",
        data = { context_uid = context_uid },
    })
end

function UTILS.AddContextItem(interactive, item)
    if type(item) ~= "table" then
        return
    end

    if not current_build then
        return error(
            "zUI: context items can only be added while building a context panel.",
            2
        )
    end

    assert(not item.properties or item.properties.Loading == nil or type(item.properties.Loading) == "boolean",
        "zUI: item property 'Loading' must be a boolean or nil.")
    assert(not item.properties or item.properties.LeftBadge == nil or type(item.properties.LeftBadge) == "string",
        "zUI: item property 'LeftBadge' must be a string or nil.")
    assert(not item.properties or item.properties.RightBadge == nil or type(item.properties.RightBadge) == "string",
        "zUI: item property 'RightBadge' must be a string or nil.")

    local index = #current_build.items + 1
    item.accordionDepth = current_accordion_depth
    accordion_sibling_counts[current_accordion_depth] = (accordion_sibling_counts[current_accordion_depth] or 0) + 1
    local parent_path = current_accordion_depth > 0 and accordion_paths[current_accordion_depth - 1] or nil
    local logical_path = parent_path
        and ("%s.%s"):format(parent_path, accordion_sibling_counts[current_accordion_depth])
        or tostring(accordion_sibling_counts[current_accordion_depth])

    if interactive then
        if item.type ~= "submenu"
            and (not item.handler or not item.handler["__cfx_functionReference"])
        then
            item.handler = function() end
        end

        item.uid = ("zUI.ItemIdentifier@%s:%s#%s"):format(
            current_build.panel_id,
            item.type,
            logical_path
        )
        local accordion_key
        if item.type == "accordion" then
            accordion_key = ("%s@%s@%s"):format(
                current_context and current_context.uid or "",
                current_build.panel_id,
                item.uid
            )
            item.expanded = accordion_states[accordion_key] == true
        end
        tbl_items_data[item.uid] = {
            handler = item.handler,
            manager = item.manager,
            accordion_key = accordion_key,
            type = item.type,
            depth = current_build.depth,
            is_disabled = item.properties and (item.properties.IsDisabled == true or item.properties.Loading == true),
            is_loading = item.properties and item.properties.Loading == true,
            value = item.value,
        }
        tbl_selectable_items[#tbl_selectable_items + 1] = item.uid
    end

    local clean_item = {}

    for key, value in pairs(item) do
        if key ~= "handler" and key ~= "manager" then
            clean_item[key] = value
        end
    end

    current_build.items[#current_build.items + 1] = clean_item

    if item.type == "accordion" and item.expanded and item.properties.IsDisabled ~= true then
        local previous_depth = current_accordion_depth
        accordion_paths[previous_depth] = logical_path
        accordion_sibling_counts[previous_depth + 1] = 0
        current_accordion_depth = previous_depth + 1
        local success, err = pcall(item.manager)
        current_accordion_depth = previous_depth
        accordion_paths[previous_depth] = nil
        if not success then error(err, 0) end
    end

    return item.uid
end

local function BuildPanelItems(manager, panel_id, depth)
    local previous_build = current_build
    local build = {
        items = {},
        panel_id = panel_id,
        depth = depth,
    }

    current_build = build
    local previous_accordion_depth = current_accordion_depth
    local previous_paths = accordion_paths
    local previous_counts = accordion_sibling_counts
    current_accordion_depth = 0
    accordion_paths = {}
    accordion_sibling_counts = { [0] = 0 }

    local success, err = pcall(function()
        UTILS.WithEnvironment("context", function()
            manager(table.unpack(
                current_context_arguments,
                1,
                current_context_argument_count
            ))
        end)
    end)

    current_build = previous_build
    current_accordion_depth = previous_accordion_depth
    accordion_paths = previous_paths
    accordion_sibling_counts = previous_counts

    if not success then
        print(("^1[zUI] Context manager error: %s^7"):format(err))
        return nil
    end

    return build.items
end

local function SendPanelItems(action, panel_id, parent_uid, depth, items)
    local fingerprint_key = ("%s@%s"):format(
        current_context and current_context.uid or "",
        panel_id
    )
    local fingerprint = json.encode(items)

    if last_items_fingerprints[fingerprint_key] == fingerprint then
        return
    end

    last_items_fingerprints[fingerprint_key] = fingerprint

    SendNUIMessage({
        action = action,
        data = {
            items = items,
            context_uid = current_context and current_context.uid,
            panel_id = panel_id,
            parent_uid = parent_uid,
            depth = depth,
        },
    })
end

local function CloseSubmenusAfterDepth(depth)
    local changed = false

    for index = #open_submenus, depth + 1, -1 do
        local submenu = open_submenus[index]
        if submenu then
            last_items_fingerprints[("%s@%s"):format(
                current_context and current_context.uid or "",
                submenu.panel_id
            )] = nil
        end
        open_submenus[index] = nil
        changed = true
    end

    if changed then
        SendNUIMessage({
            action = "zUIv3:webapp:context:submenu:close_after",
            data = { depth = depth },
        })
    end
end

local function OpenSubmenu(data, parent_uid)
    if not data or data.type ~= "submenu" or not data.manager or data.is_disabled then
        return
    end

    local depth = data.depth + 1
    local existing = open_submenus[depth]

    if existing and existing.parent_uid == parent_uid then
        CloseSubmenusAfterDepth(depth)
        return
    end

    CloseSubmenusAfterDepth(data.depth)

    local panel_id = parent_uid
    local items = BuildPanelItems(data.manager, panel_id, depth)
    if not items or #items == 0 then return end

    open_submenus[depth] = {
        manager = data.manager,
        panel_id = panel_id,
        parent_uid = parent_uid,
        depth = depth,
    }

    SendPanelItems(
        "zUIv3:webapp:context:submenu:open",
        panel_id,
        parent_uid,
        depth,
        items
    )
end

function UTILS.UpdateContextItems(obj_context, ...)
    current_context = obj_context
    current_context_argument_count = select("#", ...)
    current_context_arguments = { ... }
    tbl_selectable_items = {}

    if #open_submenus == 0 then
        tbl_items_data = {}
        local root_items = BuildPanelItems(obj_context.manager, "root", 0)
        if not root_items or #root_items == 0 then return false end

        SendPanelItems(
            "zUIv3:webapp:context:update_items",
            "root",
            nil,
            0,
            root_items
        )
    end

    for depth = 1, #open_submenus do
        local submenu = open_submenus[depth]
        local items = BuildPanelItems(submenu.manager, submenu.panel_id, depth)

        if not items or #items == 0 then
            CloseSubmenusAfterDepth(depth - 1)
            break
        end

        if items then
            SendPanelItems(
                "zUIv3:webapp:context:submenu:update",
                submenu.panel_id,
                submenu.parent_uid,
                depth,
                items
            )
        end
    end

    if hovered_item_uid then
        hovered_item_data = tbl_items_data[hovered_item_uid]
        if not hovered_item_data then
            hovered_item_uid = nil
        end
    end
    return true
end

RegisterNUICallback("zUIv3:webapp:context:item_hovered", function(item, cb)
    local uid = item and item.uid
    local is_hovered = item and item.hovered == true

    if is_hovered then
        local data = uid and tbl_items_data[uid]

        if data and not data.is_loading and uid ~= hovered_item_uid then
            UTILS.ClearContextHoveredItem()
            hovered_item_uid = uid
            hovered_item_data = data
            InvokeContextItemHandler(data, false, true)

            if data.type == "submenu" then
                OpenSubmenu(data, uid)
            else
                CloseSubmenusAfterDepth(data.depth)
            end
        end
    elseif uid == hovered_item_uid then
        UTILS.ClearContextHoveredItem()
    end

    cb({})
end)

RegisterNUICallback("zUIv3:webapp:context:keybind_change", function(item, cb)
    local data = item and item.uid and tbl_items_data[item.uid]

    if data and data.type == "keybind" and not data.is_disabled
        and type(item.value) == "string" and item.value ~= ""
        and UTILS.IsKeyboardKey(item.value)
        and item.value ~= "BACK" and item.value ~= "ESCAPE"
    then
        data.value = item.value
        InvokeContextItemHandler(data, false, true, true, data.value)
        cb({ ok = true })
        return
    end

    cb({ ok = false })
end)

RegisterNUICallback("zUIv3:webapp:context:item_selected", function(item, cb)
    local data = item and item.uid and tbl_items_data[item.uid]

    if data and data.type == "accordion" and data.accordion_key and not data.is_disabled then
        accordion_states[data.accordion_key] = not accordion_states[data.accordion_key]
        UTILS.ClearContextItemsSnapshots(current_context.uid)
        UTILS.UpdateContextItems(current_context, table.unpack(
            current_context_arguments, 1, current_context_argument_count
        ))
    elseif data and data.type == "submenu" and not data.is_disabled then
        OpenSubmenu(data, item.uid)
    elseif data and not data.is_disabled then
        InvokeContextItemHandler(data, true, true)
    end

    cb({})
end)
