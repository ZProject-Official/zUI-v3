local registered = false

function UTILS.RegisterContext()
    if not registered then
        registered = true
        RegisterCommand("+zUI.UTILS.HandleContext", function()
            SetNuiFocus(true, true)
            SetNuiFocusKeepInput(true)
            UTILS.HandleContext()
        end, false)
        RegisterCommand("-zUI.UTILS.HandleContext", function()
            SetNuiFocus(false, false)
            SetNuiFocusKeepInput(false)
        end, false)
    end
end

RegisterKeyMapping("+zUI.UTILS.HandleContext", "Manage context focus", "keyboard", "LMENU")
