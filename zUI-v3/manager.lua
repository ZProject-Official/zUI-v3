CACHE["menus"] = {}

AddEventHandler('onClientResourceStop', function(resource)
    if resource ~= nil and resource ~= CACHE["resource"] then
        if UTILS.CloseContextForResource then
            UTILS.CloseContextForResource(resource)
        end

        if UTILS.ClearMenuResourceState then
            UTILS.ClearMenuResourceState(resource)
        end

        if UTILS.ClearMenuRegistrationsForResource then
            UTILS.ClearMenuRegistrationsForResource(resource)
        end

        if zUI.CurrentMenu
            and UTILS.GetResourceFromUid(zUI.CurrentMenu) == resource
        then
            SendNUIMessage({
                action = "zUIv3:webapp:menu:hide"
            })
            zUI.CurrentMenu = nil
            UTILS.ApplyMenuMouse(nil)
        end

        CACHE["menus"][resource] = nil

        if UTILS.RemoveContextsForResource then
            local removed_context_uids = UTILS.RemoveContextsForResource(resource)

            if UTILS.ClearContextItemsSnapshots then
                for i = 1, #removed_context_uids do
                    UTILS.ClearContextItemsSnapshots(removed_context_uids[i])
                end
            end
        end

    end
end)
