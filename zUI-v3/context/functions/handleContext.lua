local entity_types = {
    [1] = "ped",
    [2] = "vehicle",
    [3] = "prop"
}

local VECTOR_CONTEXT_SCREEN_RADIUS = 0.05

local shape_test = nil
local shape_test_end = nil

local cursor_target = {
    type = nil,
    entity = nil,
    coords = nil
}

local selected_entity = nil
local selected_coords = nil
local is_context_loop_running = false

local function NormalizeVector(v)
    local length = math.sqrt(
        v.x * v.x +
        v.y * v.y +
        v.z * v.z
    )

    if length == 0.0 then
        return vector3(0.0, 0.0, 0.0)
    end

    return vector3(
        v.x / length,
        v.y / length,
        v.z / length
    )
end

local function CrossProduct(a, b)
    return vector3(
        a.y * b.z - a.z * b.y,
        a.z * b.x - a.x * b.z,
        a.x * b.y - a.y * b.x
    )
end

local function GetCursorWorldRay()
    local cursor_x, cursor_y = GetNuiCursorPosition()
    local screen_width, screen_height = GetActualScreenResolution()

    if screen_width <= 0 or screen_height <= 0 then
        return nil, nil
    end

    local cam_coords = GetFinalRenderedCamCoord()
    local cam_rot = GetFinalRenderedCamRot(2)
    local cam_fov = GetFinalRenderedCamFov()

    local pitch = math.rad(cam_rot.x)
    local yaw = math.rad(cam_rot.z)

    local forward = NormalizeVector(vector3(
        -math.sin(yaw) * math.cos(pitch),
        math.cos(yaw) * math.cos(pitch),
        math.sin(pitch)
    ))

    local right = NormalizeVector(vector3(
        math.cos(yaw),
        math.sin(yaw),
        0.0
    ))

    local up = NormalizeVector(
        CrossProduct(right, forward)
    )

    local cursor_ndc_x =
        (cursor_x / screen_width) * 2.0 - 1.0

    local cursor_ndc_y =
        1.0 - (cursor_y / screen_height) * 2.0

    local aspect_ratio =
        screen_width / screen_height

    local tan_fov =
        math.tan(math.rad(cam_fov) * 0.5)

    local direction = NormalizeVector(vector3(
        forward.x
        + right.x * cursor_ndc_x * tan_fov * aspect_ratio
        + up.x * cursor_ndc_y * tan_fov,

        forward.y
        + right.y * cursor_ndc_x * tan_fov * aspect_ratio
        + up.y * cursor_ndc_y * tan_fov,

        forward.z
        + right.z * cursor_ndc_x * tan_fov * aspect_ratio
        + up.z * cursor_ndc_y * tan_fov
    ))

    return cam_coords, direction
end

local function GetCursorTarget()
    if shape_test then
        local tested_ray_end = shape_test_end
        local status, hit, hit_coords, _, entity =
            GetShapeTestResult(shape_test)

        if status == 2 then
            shape_test = nil
            shape_test_end = nil

            if hit == true or hit == 1 then
                if entity ~= 0 and DoesEntityExist(entity) then
                    local entity_type = GetEntityType(entity)

                    if entity_type >= 1 and entity_type <= 3 then
                        cursor_target.type = "entity"
                        cursor_target.entity = entity
                        cursor_target.coords = hit_coords
                    else
                        cursor_target.type = "nothing"
                        cursor_target.entity = nil
                        cursor_target.coords = hit_coords
                    end
                else
                    cursor_target.type = "nothing"
                    cursor_target.entity = nil
                    cursor_target.coords = hit_coords
                end
            else
                cursor_target.type = "sky"
                cursor_target.entity = nil
                cursor_target.coords = tested_ray_end
            end
        elseif status == 0 then
            shape_test = nil
            shape_test_end = nil
        end
    end

    if not shape_test then
        local ray_start, ray_direction =
            GetCursorWorldRay()

        if ray_start and ray_direction then
            local ray_end =
                ray_start + (ray_direction * 500.0)

            shape_test = StartShapeTestLosProbe(
                ray_start.x,
                ray_start.y,
                ray_start.z,
                ray_end.x,
                ray_end.y,
                ray_end.z,
                511,
                0,
                7
            )
            shape_test_end = ray_end
        end
    end

    return
        cursor_target.type,
        cursor_target.entity,
        cursor_target.coords
end

local active_context = nil
local active_entity = nil
local active_coords = nil
local last_context_update = nil
local is_cursor_over_context = false

RegisterNUICallback("zUIv3:webapp:context:set_cursor_inside", function(data, cb)
    is_cursor_over_context = data and data.state == true
    cb({})
end)

local function CloseContextMenu()
    is_cursor_over_context = false

    if not active_context then
        return
    end

    UTILS.ClearContextHoveredItem()
    UTILS.ResetContextNavigation(active_context.uid)

    active_context = nil
    active_entity = nil
    active_coords = nil
    last_context_update = nil

    SendNUIMessage({
        action = "zUIv3:webapp:context:hide",
    })
end

function UTILS.CloseContextMenu()
    CloseContextMenu()
    selected_entity = nil
    selected_coords = nil
end

UTILS.CloseContextForResource = function(resource)
    if not active_context then return end

    for i = 1, #(active_context.registrations or {}) do
        if active_context.registrations[i].resource == resource then
            CloseContextMenu()
            return
        end
    end
end

UTILS.RequestContextRefresh = function(context_uid)
    if active_context and active_context.uid == context_uid then
        last_context_update = nil
    end
end

local function GetContextScreenPosition()
    local cursor_x, cursor_y = GetNuiCursorPosition()
    local screen_width, screen_height = GetActualScreenResolution()

    if screen_width <= 0 or screen_height <= 0 then
        return {
            x = 0.5,
            y = 0.5,
        }
    end

    return {
        x = cursor_x / screen_width,
        y = cursor_y / screen_height,
    }
end

local function OpenContextMenu(context, entity, coords)
    local position = GetContextScreenPosition()

    if active_context == context then
        active_entity = entity
        active_coords = coords
        last_context_update = nil
        UTILS.ResetContextNavigation(context.uid)

        SendNUIMessage({
            action = "zUIv3:webapp:context:move",
            data = {
                position = position,
            },
        })

        return
    end

    active_context = context
    active_entity = entity
    active_coords = coords
    last_context_update = nil
    UTILS.ResetContextNavigation(context.uid)

    SendNUIMessage({
        action = "zUIv3:webapp:context:open",
        data = {
            uid = context.uid,
            banner = context.banner,
            theme = context.theme,
            position = position,
        },
    })
end

local function FindContextForTarget(hit_type, entity, hit_coords)
    local cursor_x, cursor_y = GetNuiCursorPosition()
    local screen_width, screen_height = GetActualScreenResolution()
    local closest_vector_context = nil
    local closest_screen_distance = nil

    if screen_width > 0 and screen_height > 0 then
        local player_coords = GetEntityCoords(PlayerPedId())
        local cursor_screen_x = cursor_x / screen_width
        local cursor_screen_y = cursor_y / screen_height

        for i = 1, #CACHE["vector_contexts"] do
            local context = CACHE["vector_contexts"][i]

            if #(player_coords - context.type) <= (context.max_distance or 5.0)
            then
                local is_on_screen, context_screen_x, context_screen_y =
                    GetScreenCoordFromWorldCoord(
                        context.type.x,
                        context.type.y,
                        context.type.z
                    )

                if is_on_screen then
                    local delta_x =
                        (cursor_screen_x - context_screen_x)
                        * (screen_width / screen_height)
                    local delta_y = cursor_screen_y - context_screen_y
                    local screen_distance = math.sqrt(
                        delta_x * delta_x + delta_y * delta_y
                    )

                    if screen_distance <= VECTOR_CONTEXT_SCREEN_RADIUS
                        and (not closest_screen_distance
                            or screen_distance < closest_screen_distance)
                    then
                        closest_vector_context = context
                        closest_screen_distance = screen_distance
                    end
                end
            end
        end
    end

    if closest_vector_context then
        return closest_vector_context, closest_vector_context.type
    end

    if not hit_coords then
        return nil, nil
    end

    local target_type = nil

    if hit_type == "entity"
        and entity
        and DoesEntityExist(entity)
    then
        target_type = entity_types[GetEntityType(entity)]
    elseif hit_type == "sky" then
        target_type = "sky"
    else
        target_type = "nothing"
    end

    local context = CACHE["contexts_by_type"][target_type]

    if not context then
        return nil, nil
    end

    if target_type == "sky" then
        return context, hit_coords
    end

    local distance = #(GetFinalRenderedCamCoord() - hit_coords)

    if distance <= (context.max_distance or 50.0) then
        return context, hit_coords
    end

    return nil, nil
end

UTILS.HandleContext = function()
    if is_context_loop_running then
        return
    end

    is_context_loop_running = true

    Citizen.CreateThread(function()
        local highlighted_entities = {}

        while IsNuiFocused() do
            Citizen.Wait(0)

            DisableControlAction(0, 1, true)
            DisableControlAction(0, 2, true)
            DisableControlAction(0, 3, true)
            DisableControlAction(0, 4, true)
            DisableControlAction(0, 5, true)
            DisableControlAction(0, 6, true)
            DisableControlAction(0, 24, true)
            DisableControlAction(0, 25, true)
            DisableControlAction(0, 68, true)
            DisableControlAction(0, 69, true)
            DisableControlAction(0, 70, true)
            DisableControlAction(0, 91, true)
            DisableControlAction(0, 92, true)
            DisableControlAction(0, 106, true)
            DisableControlAction(0, 329, true)
            DisableControlAction(0, 14, true)
            DisableControlAction(0, 15, true)
            DisableControlAction(0, 16, true)
            DisableControlAction(0, 17, true)
            DisableControlAction(0, 241, true)
            DisableControlAction(0, 242, true)
            DisableControlAction(0, 261, true)
            DisableControlAction(0, 262, true)
            DisableControlAction(0, 81, true)
            DisableControlAction(0, 82, true)

            local hit_type, entity, hit_coords =
                GetCursorTarget()

            local matched_context = nil

            if hit_type == "entity"
                and entity
                and hit_coords
                and DoesEntityExist(entity)
            then
                local entity_type = GetEntityType(entity)
                local entity_type_tag = entity_types[entity_type]
                local distance = #(GetFinalRenderedCamCoord() - hit_coords)

                local context = CACHE["contexts_by_type"][entity_type_tag]

                if context
                    and distance <= (context.max_distance or 50.0)
                then
                    matched_context = context
                end
            end

            local selected_highlight = nil
            local hovered_highlight = nil

            if active_context
                and active_entity
                and DoesEntityExist(active_entity)
            then
                selected_highlight = active_entity
            end

            if matched_context
                and entity
                and DoesEntityExist(entity)
            then
                hovered_highlight = entity
            end

            for highlighted_entity in pairs(highlighted_entities) do
                if highlighted_entity ~= selected_highlight
                    and highlighted_entity ~= hovered_highlight
                then
                    if DoesEntityExist(highlighted_entity) then
                        ResetEntityAlpha(highlighted_entity)
                    end

                    highlighted_entities[highlighted_entity] = nil
                end
            end

            if selected_highlight
                and not highlighted_entities[selected_highlight]
            then
                SetEntityAlpha(selected_highlight, 150, false)
                highlighted_entities[selected_highlight] = true
            end

            if hovered_highlight
                and not highlighted_entities[hovered_highlight]
            then
                SetEntityAlpha(hovered_highlight, 150, false)
                highlighted_entities[hovered_highlight] = true
            end

            if selected_highlight
                and highlighted_entities[selected_highlight]
                and GetEntityAlpha(selected_highlight) ~= 150
            then
                SetEntityAlpha(selected_highlight, 150, false)
            end

            if hovered_highlight
                and highlighted_entities[hovered_highlight]
                and GetEntityAlpha(hovered_highlight) ~= 150
            then
                SetEntityAlpha(hovered_highlight, 150, false)
            end

            if IsDisabledControlJustPressed(0, 25)
                and not is_cursor_over_context
                and not UTILS.IsModalOpen()
            then
                local context, context_coords = FindContextForTarget(
                    hit_type,
                    entity,
                    hit_coords
                )

                if context then
                    if type(context.type) ~= "vector3"
                        and context.type ~= "nothing"
                        and hit_type == "entity"
                        and entity
                        and DoesEntityExist(entity)
                    then
                        selected_entity = entity
                    else
                        selected_entity = nil
                    end

                    selected_coords = context_coords

                    OpenContextMenu(
                        context,
                        selected_entity,
                        selected_coords
                    )
                else
                    CloseContextMenu()
                    selected_entity = nil
                    selected_coords = nil
                end
            end

            if active_context then
                if active_entity and not DoesEntityExist(active_entity) then
                    CloseContextMenu()
                else
                    local current_time = GetGameTimer()

                    if not last_context_update
                        or (active_context.refresh_interval
                            and current_time - last_context_update >= active_context.refresh_interval)
                    then
                        last_context_update = current_time

                        if UTILS.UpdateContextItems(
                            active_context,
                            active_entity,
                            active_coords
                        ) == false then
                            CloseContextMenu()
                            selected_entity = nil
                            selected_coords = nil
                        end
                    end
                end
            end
        end

        CloseContextMenu()

        for highlighted_entity in pairs(highlighted_entities) do
            if DoesEntityExist(highlighted_entity) then
                ResetEntityAlpha(highlighted_entity)
            end
        end

        highlighted_entities = {}
        selected_entity = nil
        selected_coords = nil
        shape_test = nil
        shape_test_end = nil

        cursor_target.type = nil
        cursor_target.entity = nil
        cursor_target.coords = nil

        is_context_loop_running = false
    end)
end
