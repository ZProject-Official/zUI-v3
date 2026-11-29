function UTILS.ClearMenuRegistrationsForResource(resource)
    for key, menu_uid in pairs(CACHE["key_mappings"]) do
        if UTILS.GetResourceFromUid(menu_uid) == resource then
            CACHE["key_mappings"][key] = nil
        end
    end
end
