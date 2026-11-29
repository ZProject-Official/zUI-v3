fx_version "cerulean"
game "gta5"
lua54 "yes"

author "Soren (Discord: justsoren.)"
description "zUI v3 - NUI UI library for FiveM"
license "MIT"

ui_page "web/build/index.html"

files {
    "web/build/**/*",
    "themes/*.json",
    "locales/*.json"
}

client_scripts {
    "config.lua",
    "main.lua",
    "functions/*.lua",
    "manager.lua",
    "environement.lua",
    "menu/functions/*.lua",
    "items/*.lua",
    "menu/menu.lua",
    "menu/interactions.lua",
    "context/functions/*.lua",
    "context/menu.lua",
    "modal/*.lua",
    "radial/*.lua",
    "skillcheck/*.lua",
    "interaction/*.lua",
    "debug/*.lua"
}
