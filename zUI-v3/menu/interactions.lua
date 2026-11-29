local tbl_keys = {
	{ name = "UP",     control = 172, command = "use_arrow_up",    pad = "LUP_INDEX",    description = "Navigate up in the menu" },
	{ name = "DOWN",   control = 173, command = "use_arrow_down",  pad = "LDOWN_INDEX",  description = "Navigate down in the menu" },
	{ name = "RETURN", control = 176, command = "use_enter",       pad = "RDOWN_INDEX",  description = "Confirm selection in the menu" },
	{ name = "DELETE", control = 178, command = "use_delete",      pad = "RUP_INDEX",    description = "Delete item in the menu" },
	{ name = "LEFT",   control = 174, command = "use_arrow_left",  pad = "LLEFT_INDEX",  description = "Navigate left in the menu" },
	{ name = "RIGHT",  control = 175, command = "use_arrow_right", pad = "LRIGHT_INDEX", description = "Navigate right in the menu" },
	{ name = "TAB",    control = 37,  command = "use_tab",         pad = "L1_INDEX",     description = "Switch menu tab" },
	{ name = "BACK",   control = 177, command = "use_backspace",   pad = "RRIGHT_INDEX", description = "Go back in the menu" },
}
local tbl_active_keys = {}
local tbl_active_sources = {}
local tbl_last_call = {}
local tbl_hold_start = {}
local is_interaction_loop_running = false

local REPEAT_DELAY <const> = 300
local REPEAT_SLOW <const> = 150
local REPEAT_FAST <const> = 40
local REPEAT_RAMP <const> = 1400
local accelerated_keys = { UP = true, DOWN = true, LEFT = true, RIGHT = true }
local mouse_blocked_controls = { 1, 2, 24, 25, 68, 69, 70, 91, 92, 106, 114, 140, 141, 142, 257, 263, 330, 331 }

local function GetRepeatInterval(name, held)
	if not accelerated_keys[name] then return REPEAT_SLOW end
	local progress = math.min(1.0, math.max(0.0, (held - REPEAT_DELAY) / REPEAT_RAMP))
	return REPEAT_SLOW - (REPEAT_SLOW - REPEAT_FAST) * progress
end

function UTILS.ResetMenuInteractions()
	tbl_active_keys = {}
	tbl_active_sources = {}
	tbl_last_call = {}
	tbl_hold_start = {}
end

---@param held number|nil ms the key has been held (0 on the first press); the web uses it to scale Counter steps.
local function SendInteraction(key, held)
	SendNUIMessage({
		action = "zUIv3:webapp:menu:interact",
		data = {
			key = key.name,
			held = held or 0,
		},
	})
end

local function StartInteraction(key, source)
	if UTILS.IsKeybindCapturing() then
		if source == "controller" and key.name == "BACK" then UTILS.CancelKeybindCapture() end
		return
	end
	if UTILS.IsModalOpen and UTILS.IsModalOpen() then
		return
	end

	local active_sources = tbl_active_sources[key.name]

	if not active_sources then
		active_sources = {}
		tbl_active_sources[key.name] = active_sources
	end

	if active_sources[source] then
		return
	end

	active_sources[source] = true

	if zUI.CurrentMenu == nil then
		return
	end

	for i = 1, #tbl_active_keys do
		if tbl_active_keys[i].name == key.name then
			return
		end
	end

	SendInteraction(key, 0)
	local now = GetGameTimer()
	tbl_last_call[key.name] = now
	tbl_hold_start[key.name] = now
	tbl_active_keys[#tbl_active_keys + 1] = key
end

local function StopInteraction(key, source)
	local active_sources = tbl_active_sources[key.name]

	if not active_sources then
		return
	end

	active_sources[source] = nil

	if next(active_sources) then
		return
	end

	tbl_active_sources[key.name] = nil
	tbl_last_call[key.name] = nil
	tbl_hold_start[key.name] = nil

	for i = #tbl_active_keys, 1, -1 do
		if tbl_active_keys[i].name == key.name then
			table.remove(tbl_active_keys, i)
			break
		end
	end
end

function UTILS.StartMenuInteractionLoop()
	if is_interaction_loop_running or zUI.CurrentMenu == nil then
		return
	end

	is_interaction_loop_running = true
	Citizen.CreateThread(function()
		local last_items_update = GetGameTimer()
		local last_menu_uid = zUI.CurrentMenu
		local last_menu_resource = UTILS.GetResourceFromUid(last_menu_uid)
		local resource_menus = last_menu_resource and CACHE["menus"][last_menu_resource]
		local obj_menu = resource_menus and resource_menus[last_menu_uid]

		while zUI.CurrentMenu ~= nil do
			local now = GetGameTimer()
			local current_menu_uid = zUI.CurrentMenu

			if current_menu_uid ~= last_menu_uid then
				last_menu_uid = current_menu_uid
				last_items_update = nil
				last_menu_resource = UTILS.GetResourceFromUid(current_menu_uid)
				resource_menus = last_menu_resource and CACHE["menus"][last_menu_resource]
				obj_menu = resource_menus and resource_menus[current_menu_uid]
			end

			for i = 1, #tbl_keys do
				local key = tbl_keys[i]
				DisableControlAction(0, key.control, true)
			end
			if UTILS.IsMenuMouseActive() then
				for i = 1, #mouse_blocked_controls do
					DisableControlAction(0, mouse_blocked_controls[i], true)
				end
			end

			UTILS.ValidateKeybindCapture()
			if not UTILS.IsKeybindCapturing() and not (UTILS.IsModalOpen and UTILS.IsModalOpen()) then
				for i = #tbl_active_keys, 1, -1 do
					local key = tbl_active_keys[i]

					local held = now - (tbl_hold_start[key.name] or now)
					local since_last = now - tbl_last_call[key.name]
					if held >= REPEAT_DELAY and since_last >= GetRepeatInterval(key.name, held) then
						tbl_last_call[key.name] = now
						SendInteraction(key, held)
					end
				end
			end

			if obj_menu and (
				not last_items_update
				or (obj_menu.refresh_interval
					and now - last_items_update >= obj_menu.refresh_interval)
			)
			then
				last_items_update = now
				UTILS.UpdateMenuItems(obj_menu)
			end

			UTILS.HandleHoveredItem()
			Wait(0)
		end

		UTILS.CancelKeybindCapture()
		UTILS.HandleHoveredItem()
		tbl_active_keys = {}
		tbl_active_sources = {}
		tbl_last_call = {}
		tbl_hold_start = {}
		is_interaction_loop_running = false
	end)
end

Citizen.CreateThread(function()
	while not NetworkIsPlayerActive(PlayerId()) do
		Wait(100)
	end
	for i = 1, #tbl_keys do
		local key = tbl_keys[i]
		local command_name = ("+zUI.Command@%s"):format(key.command)
		local release_command_name = ("-zUI.Command@%s"):format(key.command)
		local pad_command_name = ("+zUI.Command@%s_controller"):format(key.command)
		local pad_release_command_name = ("-zUI.Command@%s_controller"):format(key.command)

		RegisterCommand(command_name, function()
			StartInteraction(key, "keyboard")
		end, false)
		RegisterCommand(release_command_name, function()
			StopInteraction(key, "keyboard")
		end, false)
		RegisterCommand(pad_command_name, function()
			StartInteraction(key, "controller")
		end, false)
		RegisterCommand(pad_release_command_name, function()
			StopInteraction(key, "controller")
		end, false)
		RegisterKeyMapping(command_name, key.description, "keyboard", key.name)
		RegisterKeyMapping(pad_command_name, ("%s (Controller)"):format(key.description), "PAD_ANALOGBUTTON", key.pad)
	end
end)
