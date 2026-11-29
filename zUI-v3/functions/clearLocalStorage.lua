function zUI.ClearLocalStorage()
    zUI.CloseAll()
    SendNUIMessage({ action = "zUIv3:webapp:clear_local_storage" })
end
