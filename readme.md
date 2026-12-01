# Documentation zUI v3

zUI v3 est une bibliothèque de menus NUI pour FiveM développée en **Lua** côté client et **React / TypeScript** côté interface.

Cette version reprend le principe des versions précédentes de zUI avec une API simplifiée, des menus classiques, des context menus, des modals, des notifications, des thèmes personnalisables et plusieurs composants interactifs.

Auteur : **Soren** (Discord : `justsoren.`) · Licence : [MIT](LICENSE)

---

## Table des matières

1. [Installation](#installation)
2. [Initialisation](#initialisation)
3. [Créer un menu](#créer-un-menu)
4. [Créer un sous-menu](#créer-un-sous-menu)
5. [Ajouter des items](#ajouter-des-items)
6. [Propriétés communes des items](#propriétés-communes-des-items)
7. [Items disponibles](#items-disponibles)
8. [Accordions](#accordions)
9. [Keybind](#keybind)
10. [Context menus](#context-menus)
11. [Modals](#modals)
12. [Confirm](#confirm)
13. [Notifications](#notifications)
14. [Help](#help)
15. [InfoBox](#infobox)
16. [Menu radial](#menu-radial)
17. [Skill check](#skill-check)
18. [Interactions 3D](#interactions-3d)
19. [Themes](#themes)
20. [Refresh et invalidation](#refresh-et-invalidation)
21. [Fonctions utilitaires](#fonctions-utilitaires)
22. [Événements globaux](#événements-globaux)
23. [Langues](#langues)
24. [Mode debug](#mode-debug)
25. [Contrôles](#contrôles)
26. [Exemple complet](#exemple-complet)

---

# Installation

Placez le dossier `zUI-v3` dans les resources de votre serveur.

Exemple :

```text
resources/
└── [libs]/
    └── zUI-v3/
```

Ajoutez ensuite la ressource dans votre `server.cfg` :

```cfg
ensure zUI-v3
```

## Build de l'interface

L'interface compilée n'est pas incluse dans ce dépôt : construisez-la une fois avant de démarrer la ressource, puis après chaque modification du dossier `web/`. Il faut [Node.js](https://nodejs.org) et [pnpm](https://pnpm.io).

```bash
cd zUI-v3/web
pnpm install
pnpm build
```

La ressource charge l'interface compilée depuis :

```text
web/build/index.html
```

---

# Initialisation

Dans une ressource cliente utilisant zUI :

```lua
local zUI = exports["zUI-v3"]:getObject()
```

Toutes les fonctions publiques sont ensuite accessibles depuis cet objet.

---

# Créer un menu

## zUI.CreateMenu

```lua
local menu = zUI.CreateMenu(
    "Titre",
    "Sous-titre",
    "Description",
    "default",
    nil,
    "F5",
    "Ouvrir le menu"
)
```

Signature :

```lua
zUI.CreateMenu(title, subtitle, description, theme, banner, key, mapping)
```

Paramètres :

- `title` : titre du menu.
- `subtitle` : sous-titre.
- `description` : description affichée dans la zone d'informations.
- `theme` : nom du thème. `nil` utilise `default`.
- `banner` : URL / chemin d'une bannière, ou `nil`.
- `key` : touche d'ouverture, par exemple `"F5"`.
- `mapping` : description affichée dans les key bindings FiveM.

`key` et `mapping` doivent être fournis ensemble.

Exemple minimal :

```lua
local menu = zUI.CreateMenu(
    "Garage",
    "Mes véhicules",
    "Sélectionnez une action",
    nil,
    nil,
    "F5",
    "Ouvrir le garage"
)
```

---

# Créer un sous-menu

```lua
local submenu = zUI.CreateSubMenu(
    menu,
    "Options",
    "Configuration",
    "Paramètres disponibles"
)
```

Signature :

```lua
zUI.CreateSubMenu(parent, title, subtitle, description, theme, banner)
```

Si aucun thème ou aucune bannière n'est fourni, le sous-menu hérite de ceux de son parent.

Un bouton peut ouvrir directement un sous-menu :

```lua
zUI.Button(
    "Options",
    "Ouvrir les options",
    { RightLabel = "→" },
    nil,
    submenu
)
```

---

# Ajouter des items

Les items sont déclarés avec `zUI.SetItems`.

```lua
zUI.SetItems(menu, function()
    zUI.Button("Mon bouton", "Description", {}, function(onSelected, onHovered)
        if onSelected then
            print("Bouton sélectionné")
        end
    end)
end)
```

## Tabs

Plusieurs fonctions peuvent être fournies à `zUI.SetItems`. Chaque fonction devient un onglet.

```lua
zUI.SetItems(menu,
    function()
        zUI.Separator("Premier onglet")
    end,
    function()
        zUI.Separator("Deuxième onglet")
    end
)
```

Le changement d'onglet se fait avec la touche configurée par zUI pour `TAB`.

---

# Propriétés communes des items

Les items interactifs acceptent une table `properties`.

Exemple :

```lua
{
    IsDisabled = false,
    Loading = false,
    LeftBadge = "FaCar",
    RightLabel = "250$",
    RightBadge = "FaArrowRight"
}
```

## IsDisabled

Désactive l'item.

```lua
zUI.Button("Acheter", nil, {
    IsDisabled = true
})
```

Un item désactivé ne peut pas être sélectionné.

## Loading

Affiche un spinner et bloque temporairement les interactions de l'item.

```lua
local loading = false

zUI.Button("Acheter", nil, {
    Loading = loading
}, function(onSelected)
    if not onSelected then return end

    loading = true

    SetTimeout(3000, function()
        loading = false
    end)
end)
```

`Loading` est géré directement par le BaseItem et fonctionne également dans les context menus pour les items compatibles.

Quand `Loading = false` ou `nil`, le loader n'est pas rendu et ne réserve aucun espace dans l'item.

## RightLabel

Ajoute un texte à droite.

```lua
zUI.Button("Argent", nil, {
    RightLabel = "2 500$"
})
```

## LeftBadge / RightBadge

Ajoute une image ou une icône à gauche / à droite de l'item.

Avec React Icons :

```lua
zUI.Button("Garage", nil, {
    LeftBadge = "FaCar",
    RightBadge = "FaArrowRight"
})
```

Avec une image distante ou un chemin NUI/local :

```lua
zUI.Button("Profil", nil, {
    LeftBadge = "https://example.com/avatar.png",
    RightBadge = "nui://ma_resource/html/icon.png"
})
```

Les badges ne sont rendus que lorsqu'une valeur valide est fournie et ne réservent aucun espace lorsqu'ils sont absents.

Icônes React Icons intégrées : `FaArrowLeft`, `FaArrowRight`, `FaBell`, `FaBolt`, `FaCar`,
`FaCheck`, `FaCircleExclamation`, `FaCircleInfo`, `FaCircleQuestion`, `FaCoins`,
`FaCrown`, `FaDollarSign`, `FaEnvelope`, `FaEye`, `FaGear`, `FaGift`, `FaHeart`,
`FaHouse`, `FaKey`, `FaLink`, `FaLocationDot`, `FaLock`, `FaPen`, `FaPlus`,
`FaShield`, `FaStar`, `FaTrash`, `FaUnlock`, `FaUser`, `FaUsers`, `FaXmark`,
`MdInventory2`, `MdOutlineDirectionsCar`, `MdOutlinePalette`, `MdOutlineSpeed`.

Ces propriétés sont communes aux items utilisant le BaseItem, y compris dans les context menus.

---

## Shortcut

Associe une touche du clavier à un item. Tant que le menu est ouvert et que l'item est dans l'onglet affiché, appuyer sur la touche déclenche l'item comme `Entrée` (checkbox, keybind, champs de saisie, sous-menu…). La touche est affichée dans l'item.

```lua
zUI.Button("Réparer", nil, { Shortcut = "R" }, function(onSelected)
    if onSelected then SetVehicleFixed(vehicle) end
end)
```

- Touches acceptées : `A`-`Z`, `0`-`9`, `F1`-`F12` et les touches nommées (`SPACE`, `INSERT`, `HOME`, …).
- Les touches de navigation (`UP`, `DOWN`, `LEFT`, `RIGHT`, `RETURN`, `BACK`, `TAB`, `DELETE`, `ESCAPE`) sont refusées.
- Chaque touche crée un key mapping FiveM `zUI shortcut (X)` : le joueur peut la réassigner dans les paramètres, et l'item affiche alors la touche réellement assignée.
- Si plusieurs items de l'onglet utilisent la même touche, le premier item actif est déclenché.
- La touche garde son action normale dans le jeu : évitez les touches déjà utilisées par le gameplay (`E`, `F`…).

Disponible dans les menus classiques.

## Confirmation avant action

Demande une confirmation (`zUI.Confirm`) avant d'exécuter l'item. Si le joueur annule, le handler n'est pas appelé et le sous-menu n'est pas ouvert.

```lua
-- Description seule
zUI.Button("Vendre le véhicule", nil, { Confirm = "Cette action est définitive." }, function(onSelected)
    if onSelected then SellVehicle() end
end)

-- Options complètes de zUI.Confirm
zUI.Checkbox("Mode hardcore", nil, hardcore, {
    Confirm = {
        Title = "Activer le mode hardcore ?",
        Description = "Vous perdrez votre inventaire à la mort.",
        ConfirmLabel = "Activer",
        Danger = true,
    },
}, function(onSelected)
    if onSelected then hardcore = not hardcore end
end)
```

`Confirm = true` utilise le titre de l'item comme description. Avec une checkbox, l'état n'est inversé à l'écran qu'après la confirmation.

Disponible dans les menus classiques.

---

# Items disponibles

## Button

```lua
zUI.Button(title, description, properties, handler, submenu)
```

Exemple :

```lua
zUI.Button("Réparer", "Réparer le véhicule", {
    RightLabel = "500$"
}, function(onSelected, onHovered)
    if onSelected then
        print("Réparation")
    end
end)
```

Disponible dans :

- Menu
- Context menu

Dans un context menu, le paramètre `submenu` de `zUI.Button` n'est pas utilisé. Utilisez `zUI.Submenu` à la place.

---

## Checkbox

```lua
zUI.Checkbox(title, description, state, properties, handler)
```

Exemple :

```lua
local enabled = false

zUI.Checkbox("Activer", "Active la fonctionnalité", enabled, {}, function(onSelected)
    if onSelected then
        enabled = not enabled
    end
end)
```

Disponible dans :

- Menu
- Context menu

---

## List

```lua
zUI.List(title, description, items, index, properties, handler)
```

Exemple :

```lua
local vehicles = { "Sultan", "Blista", "Buffalo" }
local vehicleIndex = 1

zUI.List("Véhicule", "Choisissez un modèle", vehicles, vehicleIndex, {}, function(
    onSelected,
    onHovered,
    onChange,
    index
)
    if onChange then
        vehicleIndex = index
    end
end)
```

Disponible dans les menus classiques.

---

## Slider

```lua
zUI.Slider(title, description, percentage, step, properties, handler)
```

Exemple :

```lua
local volume = 50

zUI.Slider("Volume", "Volume de la radio", volume, 5, {
    ShowPercentage = true
}, function(onSelected, onHovered, onChange, percentage)
    if onChange then
        volume = percentage
    end
end)
```

`percentage` doit être compris entre `0` et `100`.

Disponible dans les menus classiques.

---

## Counter

```lua
zUI.Counter(title, description, value, min, max, step, properties, handler)
```

Un nombre que l'on fait varier avec `←` / `→`, borné entre `min` et `max` (sans boucler). `step` vaut `1` par défaut et peut être décimal.

```lua
local quantity = 1

zUI.Counter("Quantité", "Nombre d'objets à acheter", quantity, 1, 99, 1, {
    Suffix = " x",
}, function(onSelected, onHovered, onChange, value)
    if onChange then
        quantity = value
    end
end)
```

| Propriété | Description |
| --- | --- |
| `Prefix` | Texte affiché avant le nombre (ex. `"$ "`). |
| `Suffix` | Texte affiché après le nombre (ex. `" kg"`). |

En maintenant `←` / `→`, la répétition accélère et le pas est multiplié par 5 après 1,2 s puis par 10 après 2,5 s.

Disponible dans les menus classiques.

---

## ColorList

```lua
zUI.ColorList(title, description, colors, index, properties, handler)
```

Exemple :

```lua
local colors = {
    "#FF3837",
    "#2ECC71",
    "#3498DB",
    "#F1C40F"
}

local colorIndex = 1

zUI.ColorList("Couleur", nil, colors, colorIndex, {}, function(
    onSelected,
    onHovered,
    onChange,
    index
)
    if onChange then
        colorIndex = index
    end
end)
```

Disponible dans les menus classiques.

---

## ColorPicker

```lua
zUI.ColorPicker(title, description, value, properties, handler)
```

Exemple :

```lua
local color = "#FF3837"

zUI.ColorPicker("Couleur personnalisée", nil, color, {}, function(
    onSelected,
    onHovered,
    onChange,
    value
)
    if onChange then
        color = value
    end
end)
```

Pour activer l'opacité :

```lua
zUI.ColorPicker("Couleur", nil, "#FF3837FF", {
    opacity = true
}, function(onSelected, onHovered, onChange, value)
    if onChange then
        print(value)
    end
end)
```

Disponible dans les menus classiques.

---

## SearchBar

Signature :

```lua
zUI.SearchBar(description, value, placeholder, handler)
```

Exemple :

```lua
local search = ""

zUI.SearchBar(
    "Rechercher dans le menu",
    search,
    "Votre recherche...",
    function(onSelected, onHovered, onChange, value)
        if onChange then
            search = value
        end
    end
)
```

Disponible dans les menus classiques.

---

## TextArea

```lua
zUI.TextArea(title, description, value, placeholder, properties, handler)
```

Exemple :

```lua
local text = ""

zUI.TextArea(
    "Nom du personnage",
    "Saisissez une valeur",
    text,
    "Votre texte...",
    {},
    function(onSelected, onHovered, onChange, value)
        if onChange then
            text = value
        end
    end
)
```

Disponible dans les menus classiques.

---

## LinkButton

```lua
zUI.LinkButton(title, description, link, properties, handler)
```

Exemple :

```lua
zUI.LinkButton(
    "Documentation",
    "Ouvrir le dépôt GitHub",
    "https://github.com/ZProject-Official/zUI-v3",
    {},
    function(onSelected)
        if onSelected then
            print("Lien ouvert")
        end
    end
)
```

Disponible dans les menus classiques.

---

## Separator

```lua
zUI.Separator(title, position)
```

`position` peut être :

- `"left"`
- `"center"`
- `"right"`

Exemple :

```lua
zUI.Separator("VÉHICULES", "left")
```

Disponible dans :

- Menu
- Context menu

---

## Line

```lua
zUI.Line(colors)
```

Exemple simple :

```lua
zUI.Line()
```

Exemple avec dégradé :

```lua
zUI.Line({
    "#FF3837",
    "#F1C40F",
    "#2ECC71"
})
```

Disponible dans :

- Menu
- Context menu

---

# Accordions

Un accordion permet d'afficher des items enfants directement dans le même panneau.

```lua
zUI.Accordion("Actions rapides", "Afficher les actions", {}, function()
    zUI.Button("Action 1", nil, {}, function(onSelected)
        if onSelected then
            print("Action 1")
        end
    end)

    zUI.Checkbox("Option", nil, enabled, {}, function(onSelected)
        if onSelected then
            enabled = not enabled
        end
    end)
end)
```

Les accordions peuvent être imbriqués.

```lua
zUI.Accordion("Options", nil, {}, function()
    zUI.Accordion("Avancé", nil, {}, function()
        zUI.Button("Action imbriquée")
    end)
end)
```

Disponible dans :

- Menu
- Context menu

---

# Keybind

`zUI.Keybind` permet au joueur de choisir une touche directement depuis l'interface.

```lua
zUI.Keybind(title, description, value, properties, handler)
```

Exemple :

```lua
local inventoryKey = "F2"

zUI.Keybind(
    "Ouvrir l'inventaire",
    "Choisissez une touche",
    inventoryKey,
    {},
    function(onSelected, onHovered, onChange, value)
        if onChange then
            inventoryKey = value
            print(("Nouvelle touche : %s"):format(value))
        end
    end
)
```

Lors de la capture :

- la navigation normale est bloquée ;
- la prochaine touche compatible est récupérée ;
- `Échap` ou `Backspace` annule la capture ;
- `onChange` passe à `true` lorsque la touche change.

Disponible dans :

- Menu
- Context menu

---

# Context menus

Les context menus permettent d'afficher des actions selon ce que le joueur pointe.

La touche de focus contextuel par défaut est enregistrée sur `LMENU` / Alt gauche via les key mappings FiveM.

## Types de context disponibles

- `"ped"`
- `"vehicle"`
- `"prop"`
- `"nothing"`
- `"sky"`
- `vector3`

## Création

```lua
zUI.CreateContext(contextType, theme, banner, manager, maxDistance)
```

Exemple véhicule :

```lua
zUI.CreateContext("vehicle", nil, nil, function(entity, coords)
    zUI.Separator("Véhicule", "left")
    zUI.Line()

    zUI.Button("Plaque", nil, {
        RightLabel = GetVehicleNumberPlateText(entity)
    })

    zUI.Button("Réparer", "Réparer le véhicule", {}, function(onSelected)
        if onSelected then
            SetVehicleFixed(entity)
        end
    end)
end)
```

## Context sur une position

```lua
local position = vector3(215.0, -810.0, 30.0)

zUI.CreateContext(position, nil, nil, function(_, coords)
    zUI.Button("Se téléporter", nil, {}, function(onSelected)
        if onSelected then
            SetEntityCoords(PlayerPedId(), position.x, position.y, position.z)
        end
    end)
end, 50.0)
```

## Submenu de context

Les context menus disposent de leur propre système de sous-menu.

```lua
zUI.Submenu("Informations", "Afficher plus d'informations", {}, function()
    zUI.Button("Modèle", nil, {
        RightLabel = "Sultan"
    })

    zUI.Submenu("Avancé", nil, {}, function()
        zUI.Button("Action imbriquée")
    end)
end)
```

`zUI.Submenu` est réservé aux context menus.

## Items supportés dans les context menus

- `zUI.Button`
- `zUI.Checkbox`
- `zUI.Accordion`
- `zUI.Submenu`
- `zUI.Keybind`
- `zUI.Separator`
- `zUI.Line`

`Loading` est également disponible sur les items contextuels utilisant le BaseItem.

## Confirm depuis un context menu

```lua
zUI.Button("Supprimer", nil, {}, function(onSelected)
    if not onSelected then return end

    local confirmed = zUI.Confirm(
        "Supprimer ?",
        "Cette action est irréversible.",
        {
            ConfirmLabel = "Supprimer",
            CancelLabel = "Annuler",
            Danger = true
        }
    )

    if confirmed then
        print("Suppression confirmée")
    end
end)
```

---

# Modals

`zUI.ShowModal` affiche un formulaire et attend son résultat côté Lua.

```lua
local values = zUI.ShowModal(title, inputs, options)
```

La fonction est bloquante via `Citizen.Await` jusqu'à la validation ou l'annulation.

Exemple :

```lua
local values = zUI.ShowModal("Création du personnage", {
    {
        type = "text",
        name = "firstname",
        label = "Prénom",
        placeholder = "John",
        isRequired = true,
        minLength = 2,
        maxLength = 20
    },
    {
        type = "number",
        name = "age",
        label = "Âge",
        min = 18,
        max = 99,
        defaultValue = 25
    },
    {
        type = "date",
        name = "birthdate",
        label = "Date de naissance",
        format = "JJ/MM/AAAA"
    },
    {
        type = "checkbox",
        name = "rules",
        label = "Règlement accepté",
        isRequired = true
    }
}, {
    Description = "Complétez les informations.",
    SubmitLabel = "Créer",
    CancelLabel = "Annuler"
})

if values then
    print(json.encode(values))
else
    print("Modal annulée")
end
```

## Types de champs supportés

- `text`
- `password`
- `number`
- `date`
- `textarea`
- `checkbox`
- `colorpicker`
- `select`
- `range`

## Options de modal

```lua
{
    Description = "Description",
    SubmitLabel = "Valider",
    CancelLabel = "Annuler",
    Theme = "default",
    Closable = true,
    Danger = false,
    Styles = {}
}
```

---

# Confirm

`zUI.Confirm` est un helper construit au-dessus du système de modal.

```lua
local confirmed = zUI.Confirm(
    "Supprimer le véhicule ?",
    "Cette action est irréversible."
)
```

Retour :

- `true` : confirmé ;
- `false` : annulé / fermé.

Exemple avec options :

```lua
local confirmed = zUI.Confirm(
    "Supprimer le véhicule ?",
    "Cette action est irréversible.",
    {
        ConfirmLabel = "Supprimer",
        CancelLabel = "Annuler",
        Theme = "default",
        Danger = true,
        Closable = true
    }
)

if confirmed then
    DeleteVehicle(vehicle)
end
```

---

# Notifications

## ShowNotification

```lua
local id = zUI.ShowNotification(
    "Paiement reçu",
    "Vous avez reçu ~g~2 500$~s~.",
    {
        type = "success",
        duration = 5000
    }
)
```

Types prédéfinis :

- `info`
- `success`
- `warning`
- `error`

Options principales :

```lua
{
    id = "notification-id",
    type = "success",
    icon = nil,
    banner = nil,
    image = nil,
    duration = 5000,
    theme = "default",
    styles = {}
}
```

Un badge personnalisé peut également être fourni :

```lua
zUI.ShowNotification("Annonce", "Message", {
    type = {
        content = "ANNONCE",
        color = "#FF3837"
    }
})
```

## Masquer une notification

```lua
zUI.HideNotification(id)
```

## Effacer toutes les notifications

```lua
zUI.ClearNotifications()
```

---

# Help

`zUI.ShowHelp` affiche une aide avec des touches / contrôles.

```lua
zUI.ShowHelp(
    "Maintenez pour interagir avec le véhicule",
    {
        { key = "LEFTSHIFT", label = "Maintenir" },
        "~INPUT_CONTEXT~",
        "MOUSE_LEFT"
    },
    {
        duration = 5000,
        theme = "default"
    }
)
```

Les contrôles peuvent être :

- un nom de touche ;
- un token GTA comme `~INPUT_CONTEXT~` ;
- un index de contrôle GTA ;
- une table avec `key` et `label`.

Pour masquer l'aide :

```lua
zUI.HideHelp()
```

---

# InfoBox

`zUI.ShowInfoBox` affiche un panneau d'informations.

```lua
zUI.ShowInfoBox(
    "Sultan RS",
    "Informations du véhicule",
    nil,
    {
        {
            type = "text",
            title = "Catégorie",
            value = "Sportive"
        },
        {
            type = "percent",
            title = "État moteur",
            value = 82,
            color = "#2ECC71"
        },
        {
            type = "image",
            title = "Aperçu",
            value = "https://example.com/image.png"
        }
    },
    3000
)
```

Pour masquer immédiatement l'InfoBox :

```lua
zUI.HideInfoBox()
```

---

# Menu radial

Une roue d'actions circulaire (type « roue d'armes ») : chaque action est un segment de l'anneau, le disque central affiche le libellé et la description de l'action survolée. La sélection se fait à l'**angle** de la souris par rapport au centre (pas besoin d'être exactement sur le segment). Les sous-anneaux (`zUI.RadialSubmenu`) s'imbriquent sans limite, avec un fil d'Ariane et un retour par le centre.

## API

```lua
local radial = zUI.CreateRadial(title, theme, key, mapping, mode)
zUI.SetRadialItems(radial, function()
    zUI.RadialItem(label, icon, properties, handler)
    zUI.RadialSubmenu(label, icon, properties, function()
        zUI.RadialItem(...)
    end)
end)
zUI.SetRadialMode(radial, "hold" | "toggle")
zUI.SetRadialTitle(radial, title)
zUI.OpenRadial(radial)      -- boolean : false si refusé (modal ouvert, CloseAll, menu pause...)
zUI.CloseRadial()           -- boolean : true si un radial a été fermé
zUI.IsRadialOpen(radial?)   -- boolean ; avec un UID : vrai seulement si c'est ce radial qui est ouvert
zUI.RefreshRadial()         -- relance le manager de l'anneau affiché
```

### `zUI.CreateRadial(title, theme, key, mapping, mode)` → `uid`

| Paramètre | Type | Description |
|---|---|---|
| `title` | `string?` | Titre affiché au centre de l'anneau racine. |
| `theme` | `string?` | Nom du thème (`themes/<nom>.json`, section `radial`). Défaut : `CONFIG.default_theme`. |
| `key` | `string?` | Touche par défaut (ex. `"F3"`). À fournir avec `mapping`. |
| `mapping` | `string?` | Libellé affiché dans Paramètres › Raccourcis › FiveM. |
| `mode` | `"hold"` / `"toggle"` / `nil` | Défaut `"toggle"`. Modifiable avec `zUI.SetRadialMode`. |

Modes (pour l'ouverture par touche) :
- **`hold`** : maintenir la touche ouvre la roue, bouger la souris choisit, **relâcher** valide le segment survolé (relâcher au centre = fermer). Relâcher sur un sous-menu l'ouvre ; la suite se fait au clic. Le clic fonctionne aussi pendant le maintien.
- **`toggle`** : appui = ouvrir, clic sur un segment = valider, nouvel appui / `Échap` / clic droit à la racine = fermer.

`zUI.OpenRadial` ouvre toujours avec le comportement « toggle ».

### `zUI.RadialItem(label, icon, properties, handler)` / `zUI.RadialSubmenu(label, icon, properties, manager)`

À appeler **uniquement** dans un manager (`zUI.SetRadialItems` ou `zUI.RadialSubmenu`). Les managers sont relancés à chaque affichage de l'anneau correspondant (ouverture, entrée dans un sous-anneau, retour arrière) : les items peuvent donc être dynamiques.

| Paramètre | Type | Description |
|---|---|---|
| `label` | `string` | Libellé (codes couleur `~r~` supportés). |
| `icon` | `string?` | Icône react-icons du registre (`FaCar`, `FaUser`, `MdInventory2`...) ou URL d'image. |
| `properties.IsDisabled` | `boolean?` | Grisé, non sélectionnable (« Indisponible » au centre). |
| `properties.Color` | `string?` | Couleur d'accent du segment au survol (sinon `colors.primary`). |
| `properties.Description` | `string?` | Texte affiché au centre au survol. |
| `properties.KeepOpen` | `boolean?` | (`RadialItem`) Ne ferme pas la roue ; l'anneau est rafraîchi après le handler. |
| `handler` | `fun(payload)?` | Appelé dans un thread, après la fermeture de la roue. `payload = { uid, label, index, depth, path, submenu }`. |
| `manager` | `fun()` | (`RadialSubmenu`) Construit l'anneau imbriqué. |

Jusqu'à 64 items par anneau ; au-delà de `max_items` (thème, 8 par défaut) les items sont **paginés** à la molette (indicateur de pages au centre).

## Contrôles

| Action | Souris / clavier | Manette |
|---|---|---|
| Choisir | Direction de la souris, flèches | Stick gauche |
| Valider | Clic gauche, `Entrée`, `1`–`9` / `0` (n° du segment) | A |
| Retour (à la racine : fermer) | Clic droit, clic au centre, `Retour arrière` | B |
| Fermer | `Échap`, nouvel appui sur la touche | — |
| Page suivante / précédente | Molette, `PageDown` / `PageUp` | — |

Le joueur garde ses déplacements (`SetNuiFocusKeepInput`), mais la caméra, le tir, la visée et le menu pause sont désactivés tant que la roue est ouverte. La roue refuse de s'ouvrir pendant un modal, une capture de touche, le menu pause ou un `zUI.CloseAll()`.

## Événements

| Événement | Payload |
|---|---|
| `radial:open` | `{ uid, mode }` |
| `radial:select` | `{ uid, label, index, depth, path, submenu }` — `path` = libellés des sous-menus traversés ; émis aussi à l'entrée dans un sous-menu (`submenu = true`). |
| `radial:back` | `{ uid, depth, from }` — `depth` = nouvelle profondeur, `from` = libellé du sous-anneau quitté. |
| `radial:close` | `{ uid, reason }` — `"select"`, `"user"`, `"toggle"`, `"back"`, `"api"`, `"replaced"`, `"close_all"`, `"resource_stop"`. |

```lua
zUI.On("radial:select", function(e) print(e.label, table.concat(e.path, " > ")) end, radial)
```

## Exemple

```lua
local radial = zUI.CreateRadial("Actions", nil, "F3", "Roue d'actions", "hold")
zUI.SetRadialItems(radial, function()
    zUI.RadialItem("Inventaire", "MdInventory2", { Description = "Ouvrir votre sac" }, function()
        ExecuteCommand("inventory")
    end)
    zUI.RadialItem("Facturer", "FaDollarSign", { IsDisabled = not IsJobAllowed() })
    zUI.RadialSubmenu("Animations", "FaUser", nil, function()
        zUI.RadialItem("Saluer", "FaStar", nil, function() ExecuteCommand("e wave") end)
    end)
end)
```

## Thème (`radial`)

| Clé | Type | Défaut | Description |
|---|---|---|---|
| `size` | number | `25` | Diamètre de la roue (vw). |
| `inner_radius` | number | `0.42` | Rayon intérieur / rayon extérieur (0.25–0.7). |
| `gap` | number | `2.2` | Espace entre segments (unités de l'anneau, rayon = 100). |
| `corner_radius` | number | `2.2` | Arrondi des segments (unités de l'anneau). |
| `max_items` | number | `8` | Segments par page (3–12). |
| `position` | `{ x, y }` | `{ 50, 50 }` | Centre de la roue en % de l'écran. |
| `show_center_label` | boolean | `true` | Libellé / description de l'item survolé au centre. |
| `show_labels` | boolean | `true` | Libellés sous les icônes. |
| `overlay` | boolean | `true` | Voile radial derrière la roue. |
| `shadow` | boolean | `true` | Ombre portée. |
| `sound` | boolean | `true` | Sons de survol / validation / retour. |
| `animations.onOpen` | `none`, `fadeIn`, `popIn`, `spinIn` | `popIn` | Animation d'ouverture. |
| `animations.onClose` | `none`, `fadeOut`, `popOut`, `spinOut` | `popOut` | Animation de fermeture. |
| `colors.overlay` | couleur | | Voile. |
| `colors.background` | couleur | | Plateau et disque central. |
| `colors.segment` / `segment_hover` / `segment_disabled` | couleur | | Segments. |
| `colors.primary` | couleur | | Accent (arc de survol, icône survolée, retour). |
| `colors.text` / `muted` / `border` | couleur | | Textes et bordures. |
| `font` | URL | Sora | URL Google Fonts. |

---

# Skill check

Mini-jeu de réflexe : une aiguille fait le tour d'un cercle, le joueur doit appuyer sur la touche affichée au centre pendant que l'aiguille traverse la zone colorée. Le joueur **garde le contrôle** de son personnage (pas de focus NUI).

## `zUI.SkillCheck(difficulty, options)`

Bloque le thread appelant jusqu'à la fin du test et retourne `true` (réussi) ou `false` (raté, annulé ou refusé).

```lua
local success = zUI.SkillCheck(difficulty, options)
```

| Paramètre | Type | Description |
|---|---|---|
| `difficulty` | `string \| table \| table[]` | `"easy"`, `"medium"`, `"hard"`, une difficulté personnalisée `{ areaSize = degrés, speedMultiplier = nombre }`, ou un **tableau** de ces valeurs pour enchaîner plusieurs manches (toutes doivent être réussies). |
| `options` | `table \| nil` | Voir ci-dessous. |

| Difficulté | `areaSize` (°) | `speedMultiplier` | Durée d'un tour |
|---|---|---|---|
| `easy` | 50 | 1 | 2,2 s |
| `medium` | 40 | 1.5 | ≈ 1,47 s |
| `hard` | 25 | 1.75 | ≈ 1,26 s |

`areaSize` est borné entre 5 et 180°. Un tour complet = `2200 ms / speedMultiplier`.

| Option | Type | Défaut | Description |
|---|---|---|---|
| `Key` | `string \| (string\|table)[] \| table` | `"E"` | Touche attendue. Avec un tableau, une touche est tirée au hasard à chaque manche. Une touche personnalisée s'écrit `{ Control = 51, Label = "E", Pad = "b_8" }` (`Pad` optionnel : libellé manette). |
| `Theme` | `string` | `CONFIG.default_theme` | Thème à utiliser (section `skillcheck`). |
| `Title` | `string` | — | Texte au-dessus du cercle (codes couleur `~r~` acceptés). |
| `Label` | `string` | — | Texte sous le cercle. |
| `DisableControls` | `boolean` | `true` | Désactive l'action de jeu des touches utilisées pendant le test (ex. `SPACE` ne fait plus sauter). |

Touches prises en charge : `E F G H Q R X C B Z SPACE ENTER W A S D T Y U K L M N 1-9 LMB RMB`. Les touches courantes ont un équivalent manette (ex. `E` → LB, `F` → Y, `X` → A, `SPACE` → X) ; le libellé manette est affiché automatiquement si le joueur utilise une manette au lancement.

Règles :
- appuyer hors de la zone, ou sur une **autre** touche de la liste `Key`, est un échec ;
- un tour complet sans appui est un échec ;
- la position de la zone change à chaque manche et ne chevauche jamais le départ de l'aiguille ;
- **un seul skill check à la fois** : un appel pendant qu'un test est en cours retourne immédiatement `false` (pas de file d'attente) ;
- refusé (retourne `false`) pendant `zUI.CloseAll()`.

```lua
-- Simple
if zUI.SkillCheck("medium") then
    print("Réussi !")
end

-- Trois manches, touche aléatoire parmi E / F / G
local ok = zUI.SkillCheck({ "easy", "medium", "hard" }, {
    Key = { "E", "F", "G" },
    Title = "Crochetage",
    Label = "Appuyez quand l'aiguille est dans la zone",
})

-- Difficulté personnalisée
local ok = zUI.SkillCheck({ areaSize = 70, speedMultiplier = 0.8 }, { Key = "SPACE" })
```

## `zUI.CancelSkillCheck()`

Annule le test en cours : `zUI.SkillCheck` retourne `false`. Retourne `true` si un test a été annulé.

## `zUI.IsSkillCheckActive()`

Retourne `true` si un skill check est en cours.

Le test en cours est aussi annulé par `zUI.CloseAll()` et à l'arrêt de la ressource qui l'a lancé.

## Événements

Le `uid` est l'identifiant du test (`zUI.SkillCheckIdentifier@<ressource>#<n>`).

| Événement | Payload |
|---|---|
| `skillcheck:start` | `{ uid, rounds, resource }` |
| `skillcheck:round` | `{ uid, round, total, success }` |
| `skillcheck:result` | `{ uid, success, reason, resource }` — `reason` : `"completed"`, `"failed"`, `"cancelled"`, `"timeout"`, `"resource_stop"` |

```lua
zUI.On("skillcheck:result", function(payload)
    print(payload.uid, payload.success, payload.reason)
end)
```

## Thème (`skillcheck`)

| Clé | Type | Description |
|---|---|---|
| `size` | `number` | Diamètre du cercle (em). |
| `stroke_width` | `number` | Épaisseur de la piste et de la zone (unités d'un viewBox 100×100, 1 à 20). |
| `position` | `{ x, y }` | Centre du widget (valeurs CSS, ex. `"50%"`, `"76%"`). |
| `shadow` | `boolean` | Ombre portée. |
| `colors.background` | `string` | Fond du disque. |
| `colors.track` | `string` | Piste. |
| `colors.zone` | `string` | Zone à viser. |
| `colors.needle` | `string` | Aiguille. |
| `colors.text` | `string` | Titre et touche. |
| `colors.muted` | `string` | Label sous le cercle. |
| `colors.key_background` / `colors.key_border` | `string` | Keycap central. |
| `colors.success` / `colors.fail` | `string` | Flash de réussite / d'échec. |
| `font` | `string` | URL Google Fonts. |
| `animations.onOpen` | `"scaleIn" \| "fadeIn" \| "slideUp" \| "none"` | Apparition. |
| `animations.onClose` | `"scaleOut" \| "fadeOut" \| "slideDown" \| "none"` | Disparition. |
| `animations.feedback` | `boolean` | Pulsation après chaque manche. |
| `sound` | `boolean` | Sons de réussite / d'échec. |

---

# Interactions 3D

Petits prompts thémés du type **[E] Ouvrir le coffre**, ancrés à une position du monde ou à une entité. Le prompt apparaît quand le joueur est à moins de `Distance`, devient **actif** (souligné, label visible) à moins de `InteractDistance`, et la touche déclenche `OnSelect`. Un seul prompt est actif à la fois : le plus proche.

Conçu pour tourner en permanence : un scan lent (500 ms) sélectionne les candidats et évalue `CanInteract` ; la boucle par frame ne tourne que s'il existe au moins un candidat, et l'interface ne reçoit un message que lorsqu'une position change réellement.

Les prompts sont suspendus (masqués, touche inactive) pendant une modal zUI, le menu pause, un écran en fondu, une capture de keybind et pendant `zUI.CloseAll()`.

## zUI.AddInteraction

```lua
local id = zUI.AddInteraction({
    Coords = vector3(215.8, -810.1, 30.7),
    Label = "Ouvrir le ~r~coffre",
    Key = "E",
    Distance = 5.0,
    InteractDistance = 1.5,
    CanInteract = function(id) return not IsPedInAnyVehicle(PlayerPedId(), false) end,
    OnSelect = function(payload)
        print(payload.uid, payload.distance)
    end,
})
```

| Paramètre | Type | Défaut | Description |
| --- | --- | --- | --- |
| `Coords` | `vector3` | — | Position fixe. `Coords` **ou** `Entity` est requis. |
| `Entity` | `number` | — | Entité suivie (véhicule, ped, objet). Le prompt disparaît si l'entité n'existe plus. |
| `Offset` | `vector3` | `nil` | Décalage. Relatif à l'entité (repère local), ou ajouté à la position du bone. |
| `Bone` | `string \| number` | `nil` | Nom de bone d'entité (`"boot"`, `"door_dside_f"`…) ou ID de bone de ped (`31086` = tête). |
| `Label` | `string` | `"Interagir"` | Texte, codes couleur `~r~` supportés. |
| `Key` | `string` | `"E"` | Nom de touche (voir ci-dessous), affiché en keycap. |
| `Control` | `number` | `nil` | ID de control GTA à écouter pour une touche non listée (`Key` sert alors uniquement à l'affichage). |
| `Distance` | `number` | `5.0` | Distance d'affichage. |
| `InteractDistance` | `number` | `1.5` | Distance d'activation (bornée à `Distance`). |
| `CanInteract` | `function(id): boolean` | `nil` | Évaluée toutes les 500 ms quand le joueur est à portée. `false` masque le prompt. |
| `OnSelect` | `function(payload)` | `nil` | Appelée quand la touche est relâchée sur le prompt actif. Exécutée dans son propre thread (peut appeler `zUI.ShowModal`, `Wait`…). Ignorée tant que l'appel précédent n'est pas terminé. |
| `Theme` | `string` | `CONFIG.default_theme` | Thème contenant une section `interaction`. |

Retourne l'identifiant `zUI.InteractionIdentifier@<resource>#<n>`.

`payload` : `{ uid, entity, coords, distance }`.

**Touches supportées** : `E`, `F`, `G`, `H`, `Q`, `R`, `X`, `Y`, `Z`, `T`, `U`, `K`, `L`, `M`, `B`, `C`, `SPACE`, `ENTER`/`RETURN`, `BACKSPACE`/`BACK`, `TAB`, `LSHIFT`, `LCONTROL`, `LMENU` (Alt), `1`–`9`, `F1`, `F2`, `F3`, `F5`, `F6`, `F7`, `LMB`, `RMB`. Les controls GTA étant partagés clavier/manette, la manette fonctionne aussi ; pour `E`, `F`, `Q`, `R`, `X`, `SPACE`, `ENTER`, `BACKSPACE`, `TAB` le keycap affiche le bouton manette quand une manette est utilisée.

> Les controls sont ceux de GTA : par exemple `E` écoute `INPUT_PICKUP` (38), `F` écoute `INPUT_ENTER` (23, aussi « monter dans un véhicule »). Choisissez une touche qui n'entre pas en conflit avec votre gameplay, ou passez `Control`.

## zUI.UpdateInteraction

```lua
zUI.UpdateInteraction(id, { Label = "Fermer le ~r~coffre", Key = "G" })
```

Accepte les mêmes champs que `zUI.AddInteraction` (partiels). Passer `CanInteract = false` / `OnSelect = false` retire la fonction. Passer `Coords` remplace `Entity` et inversement.

## zUI.RemoveInteraction / zUI.InteractionExists

```lua
if zUI.InteractionExists(id) then
    zUI.RemoveInteraction(id)
end
```

Les interactions d'une ressource sont supprimées automatiquement à son arrêt.

## zUI.SetInteractionsEnabled

```lua
zUI.SetInteractionsEnabled(false) -- cinématique : masque tous les prompts
zUI.SetInteractionsEnabled(true)
```

Masquage global et persistant jusqu'au prochain appel. `zUI.CloseAll()` masque aussi les prompts, mais seulement de façon transitoire : ils réapparaissent d'eux-mêmes au scan suivant (~500 ms).

## Événements

| Événement | Payload | Quand |
| --- | --- | --- |
| `interaction:enter` | `{ uid }` | Le prompt devient actif (plus proche, à portée d'interaction). |
| `interaction:leave` | `{ uid }` | Il n'est plus actif (éloignement, autre prompt plus proche, suspension, suppression). |
| `interaction:select` | `{ uid, entity, coords, distance }` | La touche a été pressée. |

```lua
zUI.On("interaction:select", function(event) print("sélection", event.uid) end, id)
```

## Thème (`interaction`)

```json
"interaction": {
  "scale": 1,
  "inactive_scale": 0.86,
  "min_opacity": 0.45,
  "corner_radius": 0.55,
  "shadow": true,
  "show_label_when_inactive": false,
  "animations": { "appear": "pop", "duration": 0.18 },
  "colors": {
    "background": "rgba(15, 15, 18, 0.92)",
    "text": "#F4F4F6",
    "muted": "#ABABB5",
    "primary": "#FF3837",
    "key_background": "#1C1C21",
    "key_text": "#F4F4F6"
  },
  "font": "https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&display=swap"
}
```

| Clé | Description |
| --- | --- |
| `scale` | Multiplicateur de taille (1 ≈ 1,45 vh). |
| `inactive_scale` | Échelle d'un prompt visible mais inactif (remonte vers 1 en s'approchant). |
| `min_opacity` | Opacité à la distance maximale (remonte vers 1 en s'approchant). |
| `corner_radius` | Arrondi en `em`. |
| `shadow` | Ombre portée. |
| `show_label_when_inactive` | `false` : seul le keycap est affiché tant que le prompt n'est pas actif. |
| `animations.appear` | `"pop"`, `"fade"` ou `"none"`. |
| `animations.duration` | Durée des transitions, en secondes. |
| `colors.background` / `text` / `muted` | Fond du pill, texte actif, texte inactif. |
| `colors.primary` | Accent (anneau du keycap et soulignement à l'état actif). |
| `colors.key_background` / `key_text` | Keycap. |
| `font` | URL Google Fonts. |

---

# Themes

Les thèmes sont placés dans :

```text
zUI-v3/themes/
```

Le thème par défaut est :

```text
themes/default.json
```

Le fichier peut personnaliser séparément :

- `menu`
- `info`
- `context`
- `modal`
- `help`
- `notifications`

Exemple simplifié :

```json
{
  "menu": {
    "width": 8,
    "display_banner": true,
    "display_informations": true,
    "description_position": "menu",
    "corner_radius": 0.5,
    "gap": true,
    "padding": true,
    "shadow": true,
    "hover_style": "modern",
    "checkbox_style": "default",
    "colors": {
      "background": "#121212",
      "primary": "#FF3837",
      "secondary": "#222222",
      "items": {
        "label": "#FFFFFF",
        "description": "#FFFFFF"
      }
    },
    "max_visible_items": 10
  }
}
```

Pour utiliser un thème :

```lua
local menu = zUI.CreateMenu(
    "Titre",
    "Sous-titre",
    "Description",
    "default",
    nil,
    "F5",
    "Ouvrir le menu"
)
```

---

## Héritage de thème

Un thème peut partir d'un autre avec `extends` et ne redéfinir que ce qui change :

```json
{
  "extends": "default",
  "menu": {
    "colors": {
      "primary": "#3498DB"
    }
  },
  "notifications": {
    "colors": {
      "primary": "#3498DB"
    }
  }
}
```

Enregistré sous `themes/police.json`, ce thème reprend tout `default` (tailles, animations, polices, toutes les sections) et ne change que l'accent du menu et des notifications.

- Les tables sont fusionnées clé par clé : seules les valeurs présentes dans le thème enfant remplacent celles du parent.
- Les tableaux (listes) sont remplacés en entier, pas fusionnés.
- L'héritage peut s'enchaîner (`police` → `police_dark` → …).
- Une boucle (`a` étend `b` qui étend `a`) ou un parent introuvable produit une erreur claire dans F8.
- Le parent n'est jamais modifié par ses enfants.

Exemple complet fourni : `themes/default2.json` (« zSquad Océan ») étend `default` et passe tout l'accent en bleu, avec un style de survol et des coins de menu différents.

## Fil d'Ariane

Dans la section `menu` d'un thème :

```json
"display_breadcrumb": true,
"colors": {
    "breadcrumb": "#ABABB5"
}
```

Dans un sous-menu, affiche le chemin depuis le menu principal (`Garage › Véhicule › Couleurs`). Le dernier élément utilise la couleur `title`. Le séparateur vient de la clé de langue `menu.breadcrumb_separator`.

---

# Refresh et invalidation

Les menus sont reconstruits périodiquement afin de refléter les changements de données.

Par défaut, un menu utilise un intervalle de refresh de `750 ms`.

## Modifier l'intervalle

```lua
zUI.SetRefreshInterval(menu, 250)
```

La valeur minimale est `50 ms`.

Pour désactiver le refresh automatique :

```lua
zUI.SetRefreshInterval(menu, false)
```

La fonction accepte aussi les UID de context menus.

## Forcer le refresh d'un menu

```lua
zUI.Invalidate(menu)
```

## Forcer le refresh d'un context

```lua
zUI.InvalidateContext(contextUid)
```

---

# Fonctions utilitaires

## Affichage

```lua
zUI.SetVisible(menu, true)
zUI.SetVisible(menu, false)

local visible = zUI.IsVisible(menu)
local anyOpen = zUI.IsAnyMenuOpen()
```

## Navigation

```lua
zUI.Goto(submenu)
zUI.Goback()
zUI.SwitchTab(menu, 2)
```

## Menu actuel

```lua
local currentMenu = zUI.GetCurrentMenu()
```

## Item survolé

```lua
local hoveredItem = zUI.GetHoveredItem()
```

## Modifier un menu

```lua
zUI.SetTitle(menu, "Nouveau titre")
zUI.SetSubtitle(menu, "Nouveau sous-titre")
zUI.SetDescription(menu, "Nouvelle description")
zUI.SetIsClosable(menu, true)
```

## Événements

`zUI.SetOpenHandler` et `zUI.SetCloseHandler` sont des raccourcis vers les [événements globaux](#événements-globaux) `menu:open` et `menu:close` filtrés sur le menu. Un nouvel appel remplace le handler précédent, `nil` le supprime.

```lua
zUI.SetOpenHandler(menu, function(payload)
    print("Menu ouvert", payload.uid)
end)

zUI.SetCloseHandler(menu, function()
    print("Menu fermé")
end)
```

## Navigation à la souris

```lua
zUI.SetMouseNavigation(menu, true)
```

Active le curseur pendant que le menu est ouvert : survol pour sélectionner, clic gauche pour valider, clic droit pour revenir en arrière, molette pour monter / descendre. Sur un Slider, une List, une ColorList ou un Counter, cliquer sur la moitié gauche de l'item diminue la valeur, la moitié droite l'augmente.

Le clavier et la manette restent utilisables, et le joueur peut toujours se déplacer : seules la caméra, la visée et l'attaque sont bloquées. Les sous-menus héritent du réglage de leur parent tant qu'ils n'en définissent pas un (`nil` = hériter).

---

# Événements globaux

Toutes les actions de zUI passent par un bus d'événements commun.

```lua
local id = zUI.On(event, handler, uid)   -- uid optionnel : ne reçoit que les événements de ce menu / radial / ...
zUI.Once(event, handler, uid)            -- appelé une seule fois
zUI.Off(id)
```

Le handler reçoit une table `payload` qui contient toujours `event` et, le plus souvent, `uid`. `"*"` reçoit tous les événements. Les listeners d'une ressource sont supprimés quand elle s'arrête. Une erreur dans un handler est affichée dans F8 sans bloquer les autres.

```lua
zUI.On("item:selected", function(payload)
    print(("%s a sélectionné '%s'"):format(payload.uid, payload.title))
end)

zUI.On("menu:open", function()
    DisplayRadar(false)
end, menu)
```

| Événement | Payload |
| --- | --- |
| `menu:open` | `uid`, `parent` (sous-menu) |
| `menu:close` | `uid`, `next` (menu ouvert à la place, si navigation) |
| `item:selected` | `uid` (menu), `item`, `type`, `title`, `value` |
| `item:change` | `uid` (menu), `item`, `type`, `title`, `value` (nouvelle valeur) |
| `locale:change` | `locale` |
| `radial:open` / `radial:close` / `radial:select` / `radial:back` | voir [Menu radial](#menu-radial) |
| `skillcheck:start` / `skillcheck:round` / `skillcheck:result` | voir [Skill check](#skill-check) |
| `interaction:enter` / `interaction:leave` / `interaction:select` | voir [Interactions 3D](#interactions-3d) |

---

# Langues

Les textes de zUI (boutons, validations, calendrier, mode édition…) sont traduits depuis `zUI-v3/locales/<langue>.json`. `fr` et `en` sont fournis.

```lua
-- config.lua
locale = "fr",
```

```lua
zUI.SetLocale("en")      -- change la langue à chaud (Lua et interface)
zUI.GetLocale()          -- "en"
zUI.T("common.confirm")  -- "Confirm"
```

Pour ajouter une langue, copiez `locales/en.json` sous un nouveau nom (`de.json`, `es.json`…) et traduisez les valeurs. Une clé absente retombe sur le français. Les variables s'écrivent `{nom}` et les listes (mois, jours) sont séparées par `|`.

---

# Mode debug

```lua
-- config.lua
debug = true,
```

La commande F8 `zUI.Debug` (ou `zUI.SetDebug(true|false)`) active le mode debug à chaud :

- chaque événement zUI est affiché dans F8 avec son payload ;
- un panneau en haut de l'écran affiche le menu ouvert, le temps de construction du dernier manager et son nombre d'items, le nombre de reconstructions, de messages NUI et d'événements par seconde, la mémoire Lua et la langue.

Un manager qui met plusieurs millisecondes à se construire est appelé à chaque rafraîchissement (`zUI.SetRefreshInterval`) : c'est le premier endroit à optimiser.

---

# Contrôles

Navigation standard des menus :

- `↑` / `↓` : naviguer entre les items ;
- `←` / `→` : modifier Slider / List / ColorList ;
- `Entrée` : sélectionner ;
- `Backspace` : revenir en arrière ;
- `Tab` : changer d'onglet.

En maintenant `↑` / `↓` / `←` / `→`, la répétition démarre après 300 ms puis accélère progressivement (de 150 ms à 40 ms entre deux pas).

Les mappings sont enregistrés via le système de key mappings FiveM et peuvent donc être modifiés par le joueur.

## Fermer tous les menus

```lua
local zUI = exports["zUI-v3"]:getObject()
zUI.CloseAll()
```

Ferme tous les menus classiques et contextuels de zUI, y compris leurs sous-menus, quelle que soit la ressource qui les a ouverts. Les callbacks de fermeture sont appelés et le focus clavier/souris est libéré. Cette fermeture explicite fonctionne aussi avec `SetIsClosable(false)`.

Les modales ouvertes ou en attente sont annulées : `ShowModal` retourne `nil` et `Confirm` retourne `false`. Les notifications et les blocs d'information ne sont pas des menus et restent affichés.

## Edit mode

zUI fournit également un mode d'édition de l'interface.

Glissez un bloc pour le déplacer et ses coins pour le redimensionner. Un double-clic sur le bloc rétablit sa position et sa taille par défaut. Les dispositions personnalisées existantes sont conservées jusqu'à cette réinitialisation.

Dans les thèmes, `default_position.anchor` accepte `top-left` (par défaut), `top-right`, `bottom-center` ou `bottom-right`. Les coordonnées `x` et `y` placent ce point d'ancrage ; la taille réelle du bloc est prise en compte. Une disposition réinitialisée conserve cet ancrage lors des changements de résolution.

Mapping par défaut :

```text
F7
```

Commande :

```text
zUI.SetEditMode
```

Le joueur peut changer la touche dans **Paramètres › Raccourcis clavier › FiveM**. Chaque action y a une touche principale et une touche secondaire : si F7 reste en touche principale et que la nouvelle touche est placée en secondaire, les deux ouvrent le mode édition.

### Restreindre l'accès

Par défaut, tous les joueurs peuvent ouvrir le mode édition. Pour le réserver à certains joueurs (par exemple si zUI ne sert qu'à un menu admin), définissez `edit_mode.can_open` dans `config.lua` :

```lua
-- config.lua
edit_mode = {
    can_open = function()
        return LocalPlayer.state.isAdmin
    end,
},
```

La fonction est appelée à chaque appui sur la touche. Si elle retourne `false` ou `nil`, ou si elle lève une erreur (affichée dans F8), le mode édition ne s'ouvre pas, sans message pour le joueur.

Comme la règle d'accès vit souvent dans une autre ressource (framework, système d'admin), elle peut aussi être définie depuis cette ressource :

```lua
local zUI = exports["zUI-v3"]:getObject()

zUI.SetEditModeCondition(function()
    return isAdmin
end)
```

`zUI.SetEditModeCondition` remplace la condition de `config.lua` ; `zUI.SetEditModeCondition(nil)` la rétablit. Si la ressource qui a défini la condition est arrêtée, l'appel échoue et le mode édition reste fermé jusqu'à ce qu'une nouvelle condition soit définie.

Cette restriction est côté client : elle sert à masquer un outil inutile aux joueurs, pas à protéger une action sensible. Le mode édition ne modifie que la disposition de l'interface du joueur lui-même.

Pour vider les données locales de l'interface :

```text
zUI.ClearLocalStorage
```

Accessible aussi en Lua avec `zUI.ClearLocalStorage()`. Ferme les menus et modales, quitte le mode édition, efface les préférences zUI enregistrées et l'historique d'édition, puis applique les valeurs du thème sans recharger la NUI. Les anciens placements ne sont pas réenregistrés au relâchement de la souris ou via Annuler/Refaire.


---

# Exemple complet

```lua
local zUI = exports["zUI-v3"]:getObject()

local menu = zUI.CreateMenu(
    "Garage",
    "Gestion du véhicule",
    "Actions disponibles",
    nil,
    nil,
    "F5",
    "Ouvrir le garage"
)

local optionsMenu = zUI.CreateSubMenu(
    menu,
    "Options",
    "Configuration",
    "Paramètres du véhicule"
)

local godMode = false
local vehicleIndex = 1
local vehicles = { "Sultan", "Blista", "Buffalo" }
local volume = 50
local keybind = "F2"
local loading = false

zUI.SetItems(menu, function()
    zUI.Separator("GARAGE", "left")
    zUI.Line()

    zUI.List(
        "Véhicule",
        "Choisissez un véhicule",
        vehicles,
        vehicleIndex,
        {},
        function(onSelected, onHovered, onChange, index)
            if onChange then
                vehicleIndex = index
            end
        end
    )

    zUI.Checkbox(
        "Invincible",
        "Rendre le véhicule invincible",
        godMode,
        {},
        function(onSelected)
            if onSelected then
                godMode = not godMode
            end
        end
    )

    zUI.Button(
        "Options",
        "Ouvrir les options",
        { RightLabel = "→" },
        nil,
        optionsMenu
    )

    zUI.Button(
        "Action asynchrone",
        "Exemple du système Loading",
        {
            Loading = loading
        },
        function(onSelected)
            if not onSelected then return end

            loading = true

            SetTimeout(3000, function()
                loading = false
            end)
        end
    )
end)

zUI.SetItems(optionsMenu, function()
    zUI.Slider(
        "Volume",
        "Volume de la radio",
        volume,
        5,
        {
            ShowPercentage = true
        },
        function(onSelected, onHovered, onChange, value)
            if onChange then
                volume = value
            end
        end
    )

    zUI.Keybind(
        "Touche inventaire",
        "Choisissez une touche",
        keybind,
        {},
        function(onSelected, onHovered, onChange, value)
            if onChange then
                keybind = value
            end
        end
    )

    zUI.Button("Supprimer le véhicule", nil, {}, function(onSelected)
        if not onSelected then return end

        local confirmed = zUI.Confirm(
            "Supprimer le véhicule ?",
            "Cette action est irréversible.",
            {
                ConfirmLabel = "Supprimer",
                CancelLabel = "Annuler",
                Danger = true
            }
        )

        if confirmed then
            print("Véhicule supprimé")
        end
    end)
end)

zUI.CreateContext("vehicle", nil, nil, function(entity, coords)
    zUI.Separator("VÉHICULE", "left")
    zUI.Line()

    zUI.Button("Plaque", nil, {
        RightLabel = GetVehicleNumberPlateText(entity)
    })

    zUI.Keybind(
        "Touche contextuelle",
        nil,
        keybind,
        {},
        function(onSelected, onHovered, onChange, value)
            if onChange then
                keybind = value
            end
        end
    )

    zUI.Submenu("Actions", nil, {}, function()
        zUI.Button("Réparer", nil, {}, function(onSelected)
            if onSelected then
                SetVehicleFixed(entity)
            end
        end)
    end)
end)
```

---

# Support

Pour signaler un problème ou proposer une amélioration :

- GitHub : https://github.com/ZProject-Official/zUI-v3
- Discord : https://discord.gg/hN5PZwkuGJ

# Auteur et licence

zUI v3 est développé par **Soren** (Discord : `justsoren.`).

Distribué sous licence [MIT](LICENSE) : vous pouvez utiliser, modifier et redistribuer la bibliothèque, y compris dans un projet commercial, à condition de conserver la mention de copyright et le texte de la licence.

---

**zUI v3 — ZProject**
