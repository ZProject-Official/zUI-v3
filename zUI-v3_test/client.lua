local zUI = exports["zUI-v3"]:getObject()

local KEYS = {
	menu = "F10",
	radial = "F3",
}

local state = {
	checkbox = false,
	list = 1,
	slider = 50,
	counter = 1,
	price = 2.5,
	colorList = 1,
	color = "#FF3837",
	search = "",
	text = "",
	keybind = "F2",
	loading = false,
	hardcore = false,
	mouse = false,
	interactions = nil,
	context = {
		ped = false,
		vehicle = false,
		prop = false,
		nothing = false,
		sky = false,
		position = false,
	},
	contextKeybind = "G",
	contextLoading = false,
}

local listItems = { "Standard", "Avancé", "Une option avec un libellé très long" }
local colorListItems = { "#FF3837", "#2ECC71", "#3498DB", "#F1C40F", "#9B59B6" }
local testPosition = vector3(16.604902267456, -1089.9606933594, 38.152095794678)
local testHeading = 247.99404907227

local menu = zUI.CreateMenu("zUI v3", "Démonstration", "Toutes les fonctionnalités", nil, nil, KEYS.menu, "zUI démonstration")
local itemsMenu = zUI.CreateSubMenu(menu, "Items", "Tous les items", "Items disponibles")
local propertiesMenu = zUI.CreateSubMenu(menu, "Propriétés", "Propriétés communes", "Badges, Loading, Shortcut, Confirm")
local componentsMenu = zUI.CreateSubMenu(menu, "Composants", "Interfaces", "Modals, notifications, radial...")
local systemMenu = zUI.CreateSubMenu(menu, "Système", "Réglages", "Langue, debug, souris, événements")
local deepMenu = zUI.CreateSubMenu(itemsMenu, "Sous-menu", "Fil d'Ariane", "zUI v3 › Items › Sous-menu")
local themedMenu = zUI.CreateSubMenu(systemMenu, "Thème Océan", "default2", "Hérite de default (extends)", "default2")

local function SpawnInteractions()
	if state.interactions then
		for _, id in ipairs(state.interactions) do
			if zUI.InteractionExists(id) then zUI.RemoveInteraction(id) end
		end
		state.interactions = nil
		zUI.ShowNotification("Interactions", "Prompts retirés.", { type = "info" })
		return
	end

	local ped = PlayerPedId()
	local opened = false
	local chest = zUI.AddInteraction({
		Coords = GetOffsetFromEntityInWorldCoords(ped, 0.0, 2.0, 0.0),
		Label = "Ouvrir le ~r~coffre",
		Key = "E",
		Distance = 6.0,
		InteractDistance = 1.8,
		OnSelect = function(payload)
			opened = not opened
			zUI.UpdateInteraction(payload.uid, { Label = opened and "Fermer le ~r~coffre" or "Ouvrir le ~r~coffre" })
		end,
	})
	local search = zUI.AddInteraction({
		Coords = GetOffsetFromEntityInWorldCoords(ped, 2.0, 2.0, 0.0),
		Label = "Fouiller",
		Key = "G",
		CanInteract = function() return not IsPedInAnyVehicle(PlayerPedId(), false) end,
		OnSelect = function()
			local success = zUI.SkillCheck({ "easy", "medium" }, { Key = { "E", "G" }, Title = "Fouille" })
			zUI.ShowNotification("Fouille", success and "Objet trouvé." or "Rien trouvé.", { type = success and "success" or "error" })
		end,
	})
	local vehicle = GetVehiclePedIsIn(ped, true)
	local trunk = vehicle ~= 0 and zUI.AddInteraction({
		Entity = vehicle,
		Bone = "boot",
		Offset = vector3(0.0, 0.0, 0.25),
		Label = "Coffre du véhicule",
		Key = "H",
		Distance = 8.0,
		InteractDistance = 2.0,
		OnSelect = function(payload) print("trunk", payload.entity) end,
	}) or nil

	state.interactions = { chest, search, trunk }
	zUI.ShowNotification("Interactions", "Trois prompts créés devant vous.", { type = "success" })
end

local function ShowModalDemo()
	local values = zUI.ShowModal("Création du personnage", {
		{ type = "text", name = "firstname", label = "Prénom", placeholder = "John", isRequired = true, minLength = 2, maxLength = 20 },
		{ type = "password", name = "secret", label = "Code secret", minLength = 4, maxLength = 16 },
		{ type = "number", name = "age", label = "Âge", defaultValue = 25, min = 18, max = 99, step = 1, isRequired = true },
		{ type = "date", name = "birthdate", label = "Date de naissance", format = "JJ/MM/AAAA", placeholder = "01/01/1999" },
		{ type = "textarea", name = "biography", label = "Biographie", maxLength = 180 },
		{
			type = "select",
			name = "origin",
			label = "Origine",
			options = {
				{ label = "Los Santos", value = "ls", description = "Citadin" },
				{ label = "Blaine County", value = "bc", description = "Rural" },
			},
			defaultValue = "ls",
		},
		{ type = "range", name = "reputation", label = "Réputation", min = 0, max = 100, step = 5, defaultValue = 50 },
		{ type = "colorpicker", name = "favorite_color", label = "Couleur favorite", defaultValue = "#FF3837" },
		{ type = "checkbox", name = "rules", label = "Règlement accepté", isRequired = true, defaultValue = false },
	}, {
		Description = "Tous les types de champs disponibles.",
		SubmitLabel = "Créer",
	})
	print(values and ("modal: %s"):format(json.encode(values)) or "modal: cancelled")
end

local function ShowNotificationsDemo()
	local banner = ("https://cfx-nui-%s/assets/notification-banner.svg"):format(GetCurrentResourceName())
	zUI.ShowNotification("Paiement reçu", "Vous avez reçu ~g~2 500$~s~.", { id = "demo:success", type = "success", duration = 8000 })
	zUI.ShowNotification("Annonce", "Profitez de votre session !", {
		id = "demo:announcement",
		type = { content = "Annonce", color = "#FF3837" },
		banner = banner,
		duration = 10000,
	})
	zUI.ShowNotification("Carburant faible", "Rejoignez une station-service.", { id = "demo:warning", type = "warning", duration = 12000 })
end

zUI.SetItems(menu, function()
	zUI.Button("Items", "Tous les items du menu", { LeftBadge = "MdInventory2", RightBadge = "FaArrowRight" }, nil, itemsMenu)
	zUI.Button("Propriétés", "Badges, Loading, Shortcut, Confirm", { LeftBadge = "FaGear", RightBadge = "FaArrowRight" }, nil, propertiesMenu)
	zUI.Button("Composants", "Modals, notifications, radial, skill check...", { LeftBadge = "FaBolt", RightBadge = "FaArrowRight" }, nil, componentsMenu)
	zUI.Button("Système", "Langue, debug, souris, événements", { LeftBadge = "FaShield", RightBadge = "FaArrowRight" }, nil, systemMenu)
	zUI.Line()
	zUI.Button("Fermer tout", "zUI.CloseAll()", { RightBadge = "FaXmark" }, function(onSelected)
		if onSelected then zUI.CloseAll() end
	end)
end, function()
	zUI.Separator("Second onglet", "center")
	for i = 1, 15 do
		zUI.Button(("Élément %s"):format(i), "Liste longue pour tester le défilement", { RightLabel = ("%s$"):format(i * 100) })
	end
end)

zUI.SetItems(itemsMenu, function()
	zUI.Separator("Sélection", "left")
	zUI.Checkbox("Checkbox", "Coche / décoche", state.checkbox, {}, function(onSelected)
		if onSelected then state.checkbox = not state.checkbox end
	end)
	zUI.List("List", "← / →", listItems, state.list, {}, function(_, _, onChange, index)
		if onChange then state.list = index end
	end)
	zUI.Slider("Slider", "Maintenez pour accélérer", state.slider, 5, { ShowPercentage = true }, function(_, _, onChange, value)
		if onChange then state.slider = value end
	end)
	zUI.Counter("Counter", "Maintenez ← / → : le pas accélère", state.counter, 1, 500, 1, { Suffix = " x" }, function(_, _, onChange, value)
		if onChange then state.counter = value end
	end)
	zUI.Counter("Counter décimal", nil, state.price, 0, 100, 0.5, { Prefix = "$ " }, function(_, _, onChange, value)
		if onChange then state.price = value end
	end)
	zUI.ColorList("ColorList", nil, colorListItems, state.colorList, {}, function(_, _, onChange, index)
		if onChange then state.colorList = index end
	end)
	zUI.Separator("Saisie", "left")
	zUI.ColorPicker("ColorPicker", "Entrée pour ouvrir", state.color, { opacity = true }, function(_, _, onChange, value)
		if onChange then state.color = value end
	end)
	zUI.SearchBar("SearchBar", state.search, "Rechercher...", function(_, _, onChange, value)
		if onChange then state.search = value end
	end)
	zUI.TextArea("TextArea", "Entrée pour écrire", state.text, "Votre texte...", {}, function(_, _, onChange, value)
		if onChange then state.text = value end
	end)
	zUI.Keybind("Keybind", "Entrée puis une touche", state.keybind, {}, function(_, _, onChange, value)
		if onChange then state.keybind = value end
	end)
	zUI.Separator("Autres", "left")
	zUI.Accordion("Accordion", "Déplie des items dans le menu", {}, function()
		zUI.Button("Action enfant", nil, { RightLabel = "Niveau 1" })
		zUI.Accordion("Accordion imbriqué", nil, {}, function()
			zUI.Button("Action imbriquée", nil, { RightLabel = "Niveau 2" })
		end)
	end)
	zUI.LinkButton("LinkButton", "Ouvre un lien externe", "https://github.com/ZProject-Official/zUI", {})
	zUI.Button("Sous-menu", "Affiche le fil d'Ariane", { RightBadge = "FaArrowRight" }, nil, deepMenu)
	zUI.Line({ "#FF3837", "#1C1C21" })
end)

zUI.SetItems(deepMenu, function()
	zUI.Button("Le fil d'Ariane est affiché au-dessus", nil, {})
end)

zUI.SetItems(propertiesMenu, function()
	zUI.Button("RightLabel", nil, { RightLabel = "250$" })
	zUI.Button("Badges", nil, { LeftBadge = "FaCar", RightBadge = "FaStar" })
	zUI.Button("IsDisabled", nil, { IsDisabled = true, RightLabel = "Bloqué" })
	zUI.Button("Loading pendant 3 s", nil, { Loading = state.loading, RightLabel = state.loading and nil or "Tester" }, function(onSelected)
		if not onSelected or state.loading then return end
		state.loading = true
		SetTimeout(3000, function() state.loading = false end)
	end)
	zUI.Button("Shortcut", "Appuyez sur R n'importe où dans ce menu", { Shortcut = "R" }, function(onSelected)
		if onSelected then zUI.ShowNotification("Shortcut", "Item déclenché par R.", { type = "info" }) end
	end)
	zUI.Checkbox("Confirm", "Demande une confirmation (raccourci H)", state.hardcore, {
		Shortcut = "H",
		Confirm = { Title = "Activer le mode hardcore ?", Description = "Vous perdrez tout à la mort.", Danger = true },
	}, function(onSelected)
		if onSelected then state.hardcore = not state.hardcore end
	end)
	zUI.Button("Infobox au survol", "Survolez cet item", {}, function(_, onHovered)
		if onHovered then
			zUI.ShowInfoBox("Sultan RS", "Informations du véhicule", nil, {
				{ type = "text", title = "Catégorie", value = "Sportive" },
				{ type = "percent", title = "Moteur", value = 82, color = "#2ECC71" },
				{ type = "percent", title = "Carburant", value = 56, color = "#F1C40F" },
			}, 250)
		end
	end)
end)

local radial = zUI.CreateRadial("Actions", nil, KEYS.radial, "zUI démonstration radial", "hold")
zUI.SetRadialItems(radial, function()
	zUI.RadialItem("Inventaire", "MdInventory2", { Description = "Ouvrir votre sac" }, function(payload)
		print("radial", payload.label)
	end)
	zUI.RadialItem("GPS", "FaLocationDot", { Color = "#3498DB" }, function()
		zUI.ShowNotification("GPS", "Point placé.", { type = "info" })
	end)
	zUI.RadialItem("Facturer", "FaDollarSign", { IsDisabled = true, Description = "Réservé aux métiers" })
	zUI.RadialItem("Moteur", "FaCar", { KeepOpen = true, Description = "Reste ouvert" }, function()
		local vehicle = GetVehiclePedIsIn(PlayerPedId(), false)
		if vehicle ~= 0 then SetVehicleEngineOn(vehicle, not GetIsVehicleEngineRunning(vehicle), false, true) end
	end)
	zUI.RadialSubmenu("Animations", "FaUser", { Description = "Gestes" }, function()
		for _, emote in ipairs({ "Saluer", "Applaudir", "Danser", "S'asseoir" }) do
			zUI.RadialItem(emote, "FaStar", nil, function(payload) print("emote", payload.label) end)
		end
		zUI.RadialSubmenu("Danses", "FaHeart", nil, function()
			for i = 1, 12 do
				zUI.RadialItem(("Danse %s"):format(i), "FaStar")
			end
		end)
	end)
end)

local quickRadial = zUI.CreateRadial("Rapide")
zUI.SetRadialItems(quickRadial, function()
	for i = 1, 5 do
		zUI.RadialItem(("Action %s"):format(i), "FaBolt", nil, function(payload) print("quick radial", payload.label) end)
	end
end)

zUI.SetItems(componentsMenu, function()
	zUI.Button("Modal", "Tous les types de champs", {}, function(onSelected)
		if onSelected then ShowModalDemo() end
	end)
	zUI.Button("Confirm", "zUI.Confirm", {}, function(onSelected)
		if not onSelected then return end
		local confirmed = zUI.Confirm("Supprimer le véhicule ?", "Cette action est irréversible.", { ConfirmLabel = "Supprimer", Danger = true })
		print("confirm", confirmed)
	end)
	zUI.Button("Notifications", "Succès, annonce avec bannière, alerte", {}, function(onSelected)
		if onSelected then ShowNotificationsDemo() end
	end)
	zUI.Button("Help", "Clavier, souris et contrôles GTA", {}, function(onSelected)
		if not onSelected then return end
		zUI.ShowHelp("Maintenez pour interagir", {
			{ key = "LEFTSHIFT", label = "Maintenir" },
			"~INPUT_CONTEXT~",
			"MOUSE_LEFT",
		}, { duration = 5000 })
	end)
	zUI.Button("Skill check", "Trois manches, touche aléatoire", {}, function(onSelected)
		if not onSelected then return end
		local success = zUI.SkillCheck({ "easy", "medium", "hard" }, { Key = { "E", "F", "G" }, Title = "Crochetage" })
		zUI.ShowNotification("Skill check", success and "Réussi !" or "Échoué.", { type = success and "success" or "error" })
	end)
	zUI.Button("Radial (mode clic)", ("Ou maintenez %s pour le radial complet"):format(KEYS.radial), {}, function(onSelected)
		if not onSelected then return end
		zUI.SetVisible(menu, false)
		zUI.OpenRadial(quickRadial)
	end)
	zUI.Button(state.interactions and "Retirer les interactions 3D" or "Créer des interactions 3D", "Prompts [E] / [G] / [H] devant vous", {}, function(onSelected)
		if onSelected then SpawnInteractions() end
	end)
	zUI.Button("Point de context", "Téléporte près du point vector3 (Alt + clic)", {}, function(onSelected)
		if not onSelected then return end
		SetEntityCoords(PlayerPedId(), testPosition.x + 2.0, testPosition.y, testPosition.z, false, false, false, false)
	end)
end)

zUI.SetItems(systemMenu, function()
	zUI.Button("Langue", "zUI.SetLocale", { RightLabel = zUI.GetLocale():upper() }, function(onSelected)
		if onSelected then zUI.SetLocale(zUI.GetLocale() == "fr" and "en" or "fr") end
	end)
	zUI.Button("Mode debug", "zUI.SetDebug / commande zUI.Debug", {}, function(onSelected)
		if onSelected then zUI.SetDebug() end
	end)
	zUI.Checkbox("Navigation à la souris", "zUI.SetMouseNavigation", state.mouse, {}, function(onSelected)
		if not onSelected then return end
		state.mouse = not state.mouse
		zUI.SetMouseNavigation(menu, state.mouse)
	end)
	zUI.Button("Thème hérité (default2)", "Sous-menu avec un thème qui étend default", { RightBadge = "FaArrowRight" }, nil, themedMenu)
	zUI.Button("Changer le titre", "zUI.SetTitle", {}, function(onSelected)
		if onSelected then zUI.SetTitle(menu, ("zUI v3 · %s"):format(GetGameTimer() % 1000)) end
	end)
end)

zUI.SetItems(themedMenu, function()
	zUI.Button("Même thème, accent bleu", "Seules quelques couleurs sont redéfinies", { RightLabel = "extends" })
	zUI.Checkbox("Checkbox", nil, state.checkbox, {}, function(onSelected)
		if onSelected then state.checkbox = not state.checkbox end
	end)
	zUI.Slider("Slider", nil, state.slider, 5, { ShowPercentage = true }, function(_, _, onChange, value)
		if onChange then state.slider = value end
	end)
	zUI.Button("Notification Océan", nil, {}, function(onSelected)
		if onSelected then zUI.ShowNotification("Thème Océan", "Notification avec le thème default2.", { type = "info", theme = "default2" }) end
	end)
	zUI.Button("Confirm Océan", nil, {}, function(onSelected)
		if onSelected then zUI.Confirm("Thème hérité", "Cette modale utilise default2.", { Theme = "default2" }) end
	end)
end)

zUI.SetOpenHandler(menu, function(payload)
	print("menu:open", payload.uid)
end)

zUI.SetCloseHandler(menu, function(payload)
	print("menu:close", payload.uid)
end)

zUI.On("item:change", function(payload)
	print(("item:change %s -> %s"):format(payload.title, tostring(payload.value)))
end)

zUI.On("radial:select", function(payload)
	print(("radial:select %s"):format(payload.label))
end)

zUI.On("skillcheck:result", function(payload)
	print(("skillcheck:result %s (%s)"):format(tostring(payload.success), payload.reason))
end)

Citizen.CreateThread(function()
	while true do
		local distance = #(GetEntityCoords(PlayerPedId()) - testPosition)
		if distance <= 50.0 then
			DrawMarker(28, testPosition.x, testPosition.y, testPosition.z, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.3, 0.3, 255, 56, 55, 180, false, false, 2, false, nil, nil, false)
			Citizen.Wait(0)
		else
			Citizen.Wait(500)
		end
	end
end)

zUI.CreateContext("ped", nil, nil, function(entity, coords)
	zUI.Separator("Piéton", "left")
	zUI.Button("Entité", nil, { RightLabel = tostring(entity) })
	zUI.Button("Santé", nil, { RightLabel = DoesEntityExist(entity) and tostring(GetEntityHealth(entity)) or "N/A" })
	zUI.Accordion("Actions", nil, {}, function()
		zUI.Button("Coordonnées", nil, {}, function(onSelected)
			if onSelected and coords then print(("ped %.2f %.2f %.2f"):format(coords.x, coords.y, coords.z)) end
		end)
	end)
	zUI.Checkbox("Marquer", nil, state.context.ped, {}, function(onSelected)
		if onSelected then state.context.ped = not state.context.ped end
	end)
end)

zUI.CreateContext("vehicle", nil, nil, function(entity)
	zUI.Separator("Véhicule", "left")
	zUI.Button("Plaque", nil, {
		LeftBadge = "FaCar",
		RightLabel = DoesEntityExist(entity) and GetVehicleNumberPlateText(entity) or "N/A",
	})
	zUI.Button("Moteur", nil, { RightLabel = DoesEntityExist(entity) and ("%.0f"):format(GetVehicleEngineHealth(entity)) or "N/A" })
	zUI.Checkbox("Verrouiller", nil, state.context.vehicle, {}, function(onSelected)
		if onSelected then state.context.vehicle = not state.context.vehicle end
	end)
end)

zUI.CreateContext("prop", nil, nil, function(entity, coords)
	zUI.Separator("Objet", "left")
	zUI.Button("Modèle", nil, { RightLabel = DoesEntityExist(entity) and tostring(GetEntityModel(entity)) or "N/A" })
	zUI.Button("Position", nil, { RightLabel = coords and ("%.1f, %.1f, %.1f"):format(coords.x, coords.y, coords.z) or "N/A" })
	zUI.Checkbox("Marquer", nil, state.context.prop, {}, function(onSelected)
		if onSelected then state.context.prop = not state.context.prop end
	end)
end)

zUI.CreateContext("nothing", nil, nil, function(_, coords)
	zUI.Separator("Sol", "left")
	zUI.Submenu("Coordonnées", nil, {}, function()
		zUI.Button("X", nil, { RightLabel = coords and ("%.2f"):format(coords.x) or "N/A" })
		zUI.Button("Y", nil, { RightLabel = coords and ("%.2f"):format(coords.y) or "N/A" })
		zUI.Button("Z", nil, { RightLabel = coords and ("%.2f"):format(coords.z) or "N/A" })
	end)
	zUI.Button("Placer un point GPS", nil, {}, function(onSelected)
		if onSelected and coords then SetNewWaypoint(coords.x, coords.y) end
	end)
	zUI.Checkbox("Mode construction", nil, state.context.nothing, {}, function(onSelected)
		if onSelected then state.context.nothing = not state.context.nothing end
	end)
	zUI.Button("Indisponible", nil, { IsDisabled = true, RightLabel = "Bloqué" })
end)

zUI.CreateContext("sky", nil, nil, function(_, coords)
	zUI.Separator("Ciel", "left")
	zUI.Button("Distance", nil, { RightLabel = coords and ("%.1f m"):format(#(GetEntityCoords(PlayerPedId()) - coords)) or "N/A" })
	zUI.Checkbox("Observation", nil, state.context.sky, {}, function(onSelected)
		if onSelected then state.context.sky = not state.context.sky end
	end)
end)

zUI.CreateContext(testPosition, nil, nil, function()
	zUI.Separator("Point de test", "left")
	zUI.Button("Distance", nil, { RightLabel = ("%.2f m"):format(#(GetEntityCoords(PlayerPedId()) - testPosition)) })
	zUI.Checkbox("Point actif", nil, state.context.position, {}, function(onSelected)
		if onSelected then state.context.position = not state.context.position end
	end)
	zUI.Submenu("Informations", nil, {}, function()
		zUI.Button("Rotation", nil, { RightLabel = ("%.2f°"):format(testHeading) })
		zUI.Submenu("Actions", nil, {}, function()
			zUI.Button("Se téléporter", nil, {}, function(onSelected)
				if not onSelected then return end
				SetEntityCoords(PlayerPedId(), testPosition.x, testPosition.y, testPosition.z, false, false, false, false)
				SetEntityHeading(PlayerPedId(), testHeading)
			end)
		end)
	end)
	zUI.Keybind("Touche contextuelle", nil, state.contextKeybind, {}, function(_, _, onChange, value)
		if onChange then state.contextKeybind = value end
	end)
	zUI.Button("Loading", nil, { Loading = state.contextLoading, RightLabel = state.contextLoading and nil or "Tester" }, function(onSelected)
		if not onSelected or state.contextLoading then return end
		state.contextLoading = true
		SetTimeout(3000, function() state.contextLoading = false end)
	end)
	zUI.Button("Confirm", nil, {}, function(onSelected)
		if onSelected then print("context confirm", zUI.Confirm("Confirmer l'action ?", "Depuis un context menu.")) end
	end)
end, 50.0)
