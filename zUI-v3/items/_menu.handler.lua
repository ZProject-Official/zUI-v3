local tbl_items = {}
local tbl_items_data = {}
local tbl_selected_items = {}
local last_items_fingerprints = {}
local hovered_data = nil
local hovered_uid = nil
local hovered_selection_key = nil
local accordion_states = {}
local current_build_selection_key = nil
local current_accordion_depth = 0
local accordion_paths = {}
local accordion_sibling_counts = {}
local keybind_capture = nil

local keyboard_keys = {
	RETURN = true,
	TAB = true,
	SPACE = true,
	BACK = true,
	ESCAPE = true,
	UP = true,
	DOWN = true,
	LEFT = true,
	RIGHT = true,
	INSERT = true,
	DELETE = true,
	HOME = true,
	END = true,
	PRIOR = true,
	NEXT = true,
	CAPITAL = true,
	LSHIFT = true,
	RSHIFT = true,
	LCONTROL = true,
	RCONTROL = true,
	LMENU = true,
	RMENU = true,
}

function UTILS.IsKeyboardKey(value)
	if type(value) ~= "string" or value == "" then
		return false
	end

	value = value:upper()
	if keyboard_keys[value] then
		return true
	end

	if #value == 1 and value:match("^[A-Z0-9]$") then
		return true
	end

	local function_key = tonumber(value:match("^F(%d+)$"))
	return function_key ~= nil and function_key >= 1 and function_key <= 12
end

function UTILS.IsKeybindCapturing()
	return keybind_capture ~= nil
end

function UTILS.CancelKeybindCapture()
	if not keybind_capture then return end
	local capture = keybind_capture
	keybind_capture = nil
	SetNuiFocus(capture.focus, capture.focus)
	SetNuiFocusKeepInput(capture.keep_input)
	SendNUIMessage({ action = "zUIv3:webapp:menu:keybind_cancel", data = { uid = capture.uid } })
end

function UTILS.ValidateKeybindCapture()
	if not keybind_capture then return end
	local capture = keybind_capture
	local resource = UTILS.GetResourceFromUid(zUI.CurrentMenu)
	local menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][zUI.CurrentMenu]
	local data = tbl_items_data[capture.uid]
	if not menu or menu.uid ~= capture.menu_uid or menu.current_tab ~= capture.tab
		or not data or data.type ~= "keybind" or data.is_disabled then
		UTILS.CancelKeybindCapture()
	end
end

local function GetSelectionKey(menu_uid, tab)
	return ("%s@%s"):format(menu_uid or "", tab or 1)
end

function UTILS.ResetMenuItemsSnapshot(menu_uid, tab)
	last_items_fingerprints[GetSelectionKey(menu_uid, tab)] = nil
end

function UTILS.ClearMenuResourceState(resource)
	if keybind_capture and UTILS.GetResourceFromUid(keybind_capture.menu_uid) == resource then
		UTILS.CancelKeybindCapture()
	end
	for selection_key in pairs(last_items_fingerprints) do
		local menu_uid = selection_key:match("^(.-)@%d+$")

		if UTILS.GetResourceFromUid(menu_uid) == resource then
			last_items_fingerprints[selection_key] = nil
		end
	end

	for selection_key in pairs(tbl_selected_items) do
		local menu_uid = selection_key:match("^(.-)@%d+$")

		if UTILS.GetResourceFromUid(menu_uid) == resource then
			tbl_selected_items[selection_key] = nil
		end
	end

	if hovered_selection_key then
		local hovered_menu_uid = hovered_selection_key:match("^(.-)@%d+$")

		if UTILS.GetResourceFromUid(hovered_menu_uid) == resource then
			hovered_data = nil
			hovered_uid = nil
			hovered_selection_key = nil
		end
	end
end

local function InvokeItemHandler(data, on_selected, on_hovered, on_change, value)
	if not data or not data.handler then
		return
	end

	if data.type == "slider" or data.type == "list" or data.type == "colorlist" or data.type == "counter" or
		data.type == "searchbar" or data.type == "colorpicker" or data.type == "textarea" or data.type == "keybind" then
		data.handler(on_selected, on_hovered, on_change, value)
	else
		data.handler(on_selected, on_hovered)
	end
end

local function GetCurrentMenu()
	local resource = UTILS.GetResourceFromUid(zUI.CurrentMenu)
	return resource and CACHE["menus"][resource] and CACHE["menus"][resource][zUI.CurrentMenu] or nil
end

local function RefreshAfterAction(menu_uid)
	local menu = GetCurrentMenu()
	if menu and menu.visible and (menu_uid == nil or menu.uid == menu_uid) then
		UTILS.UpdateMenuItems(menu)
	end
end

local function EmitItemEvent(event, uid, data, value)
	UTILS.Emit(event, {
		uid = zUI.CurrentMenu,
		item = uid,
		type = data.type,
		title = data.title,
		value = value,
	})
end

local function GetSelectedItemData()
	if not zUI.CurrentMenu then
		return nil, nil, nil
	end

	local resource = UTILS.GetResourceFromUid(zUI.CurrentMenu)
	local menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][zUI.CurrentMenu]
	if not menu then
		return nil, nil, nil
	end

	local selection_key = GetSelectionKey(menu.uid, menu.current_tab)
	local selected_uid = tbl_selected_items[selection_key]
	return selected_uid and tbl_items_data[selected_uid] or nil, selection_key, selected_uid
end

function UTILS.HandleHoveredItem()
	local data, selection_key, selected_uid = GetSelectedItemData()

	if hovered_data and (selected_uid ~= hovered_uid or selection_key ~= hovered_selection_key) then
		InvokeItemHandler(hovered_data, false, false, false, hovered_data.value)
	end

	if data then
		InvokeItemHandler(data, false, true, false, data.value)
	end

	hovered_data = data
	hovered_uid = selected_uid
	hovered_selection_key = selection_key
end

function UTILS.GetHoveredMenuItem()
	if not zUI.CurrentMenu then
		return nil
	end

	local data, _, uid = GetSelectedItemData()
	if not data then
		return nil
	end

	return uid
end

RegisterNUICallback("zUIv3:webapp:menu:item_hovered", function(item, cb)
	local resource = UTILS.GetResourceFromUid(zUI.CurrentMenu)
	local menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][zUI.CurrentMenu]
	if menu and item and item.menu_uid == menu.uid and item.current_tab == (menu.current_tab or 1) then
		local selection_key = GetSelectionKey(menu.uid, menu.current_tab)
		if not item.uid then
			tbl_selected_items[selection_key] = nil
		elseif tbl_items_data[item.uid] then
			tbl_selected_items[selection_key] = item.uid
		end
	end
	cb({})
end)

function UTILS.AddMenuItem(interactive, item)
	if type(item) ~= "table" then
		return
	end

	assert(not item.properties or item.properties.Loading == nil or type(item.properties.Loading) == "boolean",
		"zUI: item property 'Loading' must be a boolean or nil.")

	local index = #tbl_items + 1
	item.accordionDepth = current_accordion_depth
	accordion_sibling_counts[current_accordion_depth] = (accordion_sibling_counts[current_accordion_depth] or 0) + 1
	local parent_path = current_accordion_depth > 0 and accordion_paths[current_accordion_depth - 1] or nil
	local logical_path = parent_path
		and ("%s.%s"):format(parent_path, accordion_sibling_counts[current_accordion_depth])
		or tostring(accordion_sibling_counts[current_accordion_depth])

	if interactive then
		if not item.handler or not item.handler["__cfx_functionReference"] then
			item.handler = function() end
		end

		item.uid = ("zUI.ItemIdentifier@%s#%s"):format(item.type, logical_path)
		local accordion_key
		if item.type == "accordion" then
			accordion_key = ("%s@%s"):format(current_build_selection_key or "", item.uid)
			item.expanded = accordion_states[accordion_key] == true
		end
		local properties = item.properties
		if properties and properties.Shortcut ~= nil then
			properties.ShortcutLabel = UTILS.GetShortcutLabel(properties.Shortcut)
		end
		tbl_items_data[item.uid] = {
			handler = item.handler,
			submenu = item.submenu,
			manager = item.manager,
			accordion_key = accordion_key,
			type = item.type,
			title = item.title,
			confirm = properties and properties.Confirm,
			shortcut = properties and properties.Shortcut,
			is_disabled = properties and (properties.IsDisabled == true or properties.Loading == true),
			value = item.value or item.percentage or item.index or item.count,
		}
	end

	local clean_item = {}

	for k, v in pairs(item) do
		if k ~= "handler" and k ~= "manager" then
			clean_item[k] = v
		end
	end

	tbl_items[#tbl_items + 1] = clean_item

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

function UTILS.UpdateMenuItems(obj_menu)
	tbl_items = {}
	tbl_items_data = {}
	current_build_selection_key = GetSelectionKey(obj_menu.uid, obj_menu.current_tab)
	current_accordion_depth = 0
	accordion_paths = {}
	accordion_sibling_counts = { [0] = 0 }
	local finish_debug = UTILS.DebugBeginBuild and UTILS.DebugBeginBuild(obj_menu.uid)

	local success, err = pcall(function()
		UTILS.WithEnvironment("menu", function()
			obj_menu.items_managers[obj_menu.current_tab or 1]()
		end)
	end)

	if not success then
		print(("^1[zUI] Menu manager error: %s^7"):format(err))
		return
	end
	UTILS.ValidateKeybindCapture()

	local selection_key = GetSelectionKey(obj_menu.uid, obj_menu.current_tab)
	if not tbl_items_data[tbl_selected_items[selection_key]] then
		tbl_selected_items[selection_key] = nil
	end

	local items_fingerprint = json.encode(tbl_items)

	if last_items_fingerprints[selection_key] == items_fingerprint then
		if finish_debug then finish_debug(#tbl_items, false) end
		return
	end
	if finish_debug then finish_debug(#tbl_items, true) end

	last_items_fingerprints[selection_key] = items_fingerprint

	SendNUIMessage({
		action = "zUIv3:webapp:menu:update_items",
		data = {
			items = tbl_items,
			menu_uid = obj_menu.uid,
			current_tab = obj_menu.current_tab,
		},
	})
end

RegisterNUICallback("zUIv3:webapp:menu:item_selected", function(item, cb)
	local data = item and tbl_items_data[item.uid]

	if data and not data.is_disabled and not keybind_capture then
		if data.type == "accordion" and data.accordion_key then
			accordion_states[data.accordion_key] = not accordion_states[data.accordion_key]
			local resource = UTILS.GetResourceFromUid(zUI.CurrentMenu)
			local menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][zUI.CurrentMenu]
			if menu then UTILS.UpdateMenuItems(menu) end
			cb({})
			return
		end
		cb({})
		UTILS.SelectMenuItem(item.uid, data)
		return
	end

	cb({})
end)

local function BuildConfirmOptions(confirm, data)
	if type(confirm) == "string" then
		return UTILS.T("menu.confirm_title"), confirm, {}
	end
	if type(confirm) == "table" then
		return confirm.Title or confirm.title or UTILS.T("menu.confirm_title"),
			confirm.Description or confirm.description,
			confirm
	end
	return UTILS.T("menu.confirm_title"), data.title, {}
end

local function RunItemSelection(uid, data)
	local menu_uid = zUI.CurrentMenu
	InvokeItemHandler(data, true, true, false, data.value)
	EmitItemEvent("item:selected", uid, data, data.value)

	if data.submenu then
		zUI.Goto(data.submenu)
	else
		RefreshAfterAction(menu_uid)
	end
end

function UTILS.SelectMenuItem(uid, data)
	if not data.confirm then
		RunItemSelection(uid, data)
		return
	end

	local menu_uid = zUI.CurrentMenu
	Citizen.CreateThread(function()
		local title, description, options = BuildConfirmOptions(data.confirm, data)
		local confirmed = zUI.Confirm(title, description, options)
		local current = tbl_items_data[uid]
		if confirmed and zUI.CurrentMenu == menu_uid and current and not current.is_disabled then
			RunItemSelection(uid, current)
		else
			RefreshAfterAction(menu_uid)
		end
	end)
end

---@param key string
---@return string|nil uid of the first enabled item bound to this shortcut in the open menu
function UTILS.FindMenuShortcutItem(key)
	for i = 1, #tbl_items do
		local item = tbl_items[i]
		local data = item.uid and tbl_items_data[item.uid]
		if data and not data.is_disabled and type(data.shortcut) == "string" and data.shortcut:upper() == key then
			return item.uid
		end
	end
	return nil
end

RegisterNUICallback("zUIv3:webapp:menu:keybind_start", function(item, cb)
	local data, _, uid = GetSelectedItemData()
	if keybind_capture or not item or item.uid ~= uid or not data or data.type ~= "keybind"
		or data.is_disabled or (UTILS.IsModalOpen and UTILS.IsModalOpen()) then
		cb({ ok = false })
		return
	end
	local resource = UTILS.GetResourceFromUid(zUI.CurrentMenu)
	local menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][zUI.CurrentMenu]
	if not menu then
		cb({ ok = false })
		return
	end
	keybind_capture = {
		uid = uid, menu_uid = menu.uid, tab = menu.current_tab,
		focus = IsNuiFocused(), keep_input = IsNuiFocusKeepingInput(),
	}
	if UTILS.ResetMenuInteractions then UTILS.ResetMenuInteractions() end
	SetNuiFocus(true, false)
	SetNuiFocusKeepInput(false)
	cb({ ok = true })
	InvokeItemHandler(data, true, true, false, data.value)
end)

RegisterNUICallback("zUIv3:webapp:menu:keybind_cancel", function(item, cb)
	if keybind_capture and item and item.uid == keybind_capture.uid then
		UTILS.CancelKeybindCapture()
	end
	cb({})
end)

RegisterNUICallback("zUIv3:webapp:menu:keybind_submit", function(item, cb)
	UTILS.ValidateKeybindCapture()
	local data = item and tbl_items_data[item.uid]
	if not keybind_capture or not item or item.uid ~= keybind_capture.uid
		or not data or data.is_disabled or not UTILS.IsKeyboardKey(item.value)
		or item.value == "BACK" or item.value == "ESCAPE" then
		cb({ ok = false })
		return
	end
	UTILS.CancelKeybindCapture()
	data.value = item.value
	cb({ ok = true })
	InvokeItemHandler(data, false, true, true, data.value)
	EmitItemEvent("item:change", item.uid, data, data.value)
	RefreshAfterAction()
end)

RegisterNUICallback("zUIv3:webapp:menu:searchbar_submit", function(item, cb)
	local data = item and tbl_items_data[item.uid]
	cb({})

	if data and not data.is_disabled and not keybind_capture then
		data.value = item.value or ""
		InvokeItemHandler(data, true, true, true, data.value)
		EmitItemEvent("item:change", item.uid, data, data.value)
		RefreshAfterAction()
	end
end)

RegisterNUICallback("zUIv3:webapp:menu:colorpicker_submit", function(item, cb)
	local data = item and tbl_items_data[item.uid]
	cb({})

	if data and not data.is_disabled and not keybind_capture then
		data.value = item.value or "#808080"
		InvokeItemHandler(data, true, true, true, data.value)
		EmitItemEvent("item:change", item.uid, data, data.value)
		RefreshAfterAction()
	end
end)

RegisterNUICallback("zUIv3:webapp:menu:textarea_submit", function(item, cb)
	local data = item and tbl_items_data[item.uid]
	cb({})

	if data and not data.is_disabled and not keybind_capture then
		data.value = item.value or ""
		InvokeItemHandler(data, true, true, true, data.value)
		EmitItemEvent("item:change", item.uid, data, data.value)
		RefreshAfterAction()
	end
end)

RegisterNUICallback("zUIv3:webapp:menu:slider_change", function(item, cb)
	local data = item and tbl_items_data[item.uid]
	cb({})

	if data and not data.is_disabled and not keybind_capture then
		data.value = item.percentage or 0
		InvokeItemHandler(data, false, true, true, data.value)
		EmitItemEvent("item:change", item.uid, data, data.value)
		RefreshAfterAction()
	end
end)

RegisterNUICallback("zUIv3:webapp:menu:list_change", function(item, cb)
	local data = item and tbl_items_data[item.uid]
	cb({})

	if data and not data.is_disabled and not keybind_capture then
		data.value = item.index or 1
		InvokeItemHandler(data, false, true, true, data.value)
		EmitItemEvent("item:change", item.uid, data, data.value)
		RefreshAfterAction()
	end
end)

RegisterNUICallback("zUIv3:webapp:menu:colorlist_change", function(item, cb)
	local data = item and tbl_items_data[item.uid]
	cb({})

	if data and not data.is_disabled and not keybind_capture then
		data.value = item.index or 1
		InvokeItemHandler(data, false, true, true, data.value)
		EmitItemEvent("item:change", item.uid, data, data.value)
		RefreshAfterAction()
	end
end)

RegisterNUICallback("zUIv3:webapp:menu:counter_change", function(item, cb)
	local data = item and tbl_items_data[item.uid]
	cb({})

	if data and data.type == "counter" and not data.is_disabled and not keybind_capture
		and type(item.count) == "number" then
		data.value = item.count
		InvokeItemHandler(data, false, true, true, data.value)
		EmitItemEvent("item:change", item.uid, data, data.value)
		RefreshAfterAction()
	end
end)

RegisterNUICallback("zUIv3:webapp:menu:return", function(_, cb)
	if not keybind_capture then zUI.Goback() end
	cb({})
end)

RegisterNUICallback("zUIv3:webapp:menu:switch", function(_, cb)
	if keybind_capture then cb({}); return end
	local resource = UTILS.GetResourceFromUid(zUI.CurrentMenu)
	local menu = resource and CACHE["menus"][resource] and CACHE["menus"][resource][zUI.CurrentMenu]
	if not menu then cb({}); return end
	local current_tab = menu.current_tab
	if current_tab < #menu.items_managers then
		current_tab += 1
	else
		current_tab = 1
	end
	zUI.SwitchTab(zUI.CurrentMenu, current_tab)
	cb({})
end)
