CACHE["contexts"] = {}
CACHE["contexts_by_type"] = {}
CACHE["contexts_by_uid"] = {}
CACHE["vector_contexts"] = {}

---@param context_type "ped" | "vehicle" | "prop" | "nothing" | "sky" | vector3
---@param theme string | nil
---@param banner string | nil
---@param manager fun()
---@param max_distance number | nil
---@return string | nil
function zUI.CreateContext(context_type, theme, banner, manager, max_distance)
    local valid_context_type = type(context_type) == "vector3"
        or context_type == "ped"
        or context_type == "vehicle"
        or context_type == "prop"
        or context_type == "nothing"
        or context_type == "sky"
    assert(valid_context_type, "zUI.CreateContext: 'context_type' must be 'ped', 'vehicle', 'prop', 'nothing', 'sky', or a vector3.")
    assert(theme == nil or type(theme) == "string", "zUI.CreateContext: 'theme' must be a string or nil.")
    assert(banner == nil or type(banner) == "string", "zUI.CreateContext: 'banner' must be a string or nil.")
    assert(UTILS.IsCallable(manager), "zUI.CreateContext: 'manager' must be a function.")
    assert(max_distance == nil or (type(max_distance) == "number" and max_distance > 0), "zUI.CreateContext: 'max_distance' must be a positive number or nil.")
    local resource = GetInvokingResource()
    local contexts = CACHE["contexts"]
    CACHE["contexts"][resource] = CACHE["contexts"][resource] or {}
    CACHE["contexts"][resource].count = CACHE["contexts"][resource].count or 0
    CACHE["contexts"][resource].count += 1

    local existing = nil
    if type(context_type) == "vector3" then
        for i = 1, #CACHE["vector_contexts"] do
            if CACHE["vector_contexts"][i].type == context_type then
                existing = CACHE["vector_contexts"][i]
                break
            end
        end
    else
        existing = CACHE["contexts_by_type"][context_type]
    end

    if existing then
        existing.registrations[#existing.registrations + 1] = {
            resource = resource,
            manager = manager,
            max_distance = max_distance,
            theme = zUI.GetTheme(theme or CONFIG.default_theme).context,
            banner = banner,
        }
        existing.theme = existing.registrations[#existing.registrations].theme
        existing.banner = banner
        existing.max_distance = math.max(existing.max_distance or 0, max_distance or 50.0)
        return existing.uid
    end

    if type(context_type) ~= "string" and type(context_type) ~= "vector3" then
        return error(
            "zUI.CreateContext: 'context_type' must be ped, vehicle, prop, nothing, sky or a vector3.",
            2
        )
    end

    if type(context_type) == "string"
        and context_type ~= "ped"
        and context_type ~= "vehicle"
        and context_type ~= "prop"
        and context_type ~= "nothing"
        and context_type ~= "sky"
    then
        return error(
            ("zUI.CreateContext: unsupported context type '%s'."):format(context_type),
            2
        )
    end

    local self
    self = {
        uid = ("zUI.ContextIdentifier@%s#%s"):format(
            resource,
            CACHE["contexts"][resource].count
        ),
        resource = resource,
        type = context_type,
        theme = zUI.GetTheme(theme or CONFIG.default_theme).context,
        banner = banner,
        manager = function(entity, coords)
            local distance = coords and #(GetFinalRenderedCamCoord() - coords) or 0
            for i = 1, #self.registrations do
                local registration = self.registrations[i]
                if distance <= (registration.max_distance or 50.0) then
                    registration.manager(entity, coords)
                end
            end
        end,
        max_distance = max_distance,
        refresh_interval = nil,
        registrations = {
            {
                resource = resource,
                manager = manager,
                max_distance = max_distance,
                theme = zUI.GetTheme(theme or CONFIG.default_theme).context,
                banner = banner,
            },
        },
    }

    if type(context_type) == "vector3" then
        CACHE["vector_contexts"][#CACHE["vector_contexts"] + 1] = self
    else
        CACHE["contexts_by_type"][context_type] = self
    end

    UTILS.RegisterContext()
    contexts[#contexts + 1] = self
    CACHE["contexts_by_uid"][self.uid] = self
    return self.uid
end

function UTILS.RemoveContextsForResource(resource)
    local removed_uids = {}

    for i = #CACHE["contexts"], 1, -1 do
        local context = CACHE["contexts"][i]

        local removed_registration = false
        for registration_index = #context.registrations, 1, -1 do
            if context.registrations[registration_index].resource == resource then
                table.remove(context.registrations, registration_index)
                removed_registration = true
            end
        end

        if removed_registration then
            removed_uids[#removed_uids + 1] = context.uid
        end

        if #context.registrations == 0 then
            CACHE["contexts_by_uid"][context.uid] = nil

            if type(context.type) == "vector3" then
                for vector_index = #CACHE["vector_contexts"], 1, -1 do
                    if CACHE["vector_contexts"][vector_index] == context then
                        table.remove(CACHE["vector_contexts"], vector_index)
                        break
                    end
                end
            elseif CACHE["contexts_by_type"][context.type] == context then
                CACHE["contexts_by_type"][context.type] = nil
            end

            table.remove(CACHE["contexts"], i)
        elseif removed_registration then
            local active_registration = context.registrations[#context.registrations]
            context.resource = active_registration.resource
            context.theme = active_registration.theme
            context.banner = active_registration.banner
            local largest_distance = 0
            for registration_index = 1, #context.registrations do
                largest_distance = math.max(largest_distance,
                    context.registrations[registration_index].max_distance or 50.0)
            end
            context.max_distance = largest_distance
        end
    end

    CACHE["contexts"][resource] = nil
    return removed_uids
end

---@param context_uid string
function zUI.InvalidateContext(context_uid)
    assert(type(context_uid) == "string", "zUI.InvalidateContext: 'context_uid' must be a context UID.")
    local context = CACHE["contexts_by_uid"][context_uid]

    if not context then
        return error(
            ("zUI.InvalidateContext: the context '%s' does not exist."):format(tostring(context_uid)),
            2
        )
    end

    UTILS.ClearContextItemsSnapshots(context_uid)

    if UTILS.RequestContextRefresh then
        UTILS.RequestContextRefresh(context_uid)
    end
end
