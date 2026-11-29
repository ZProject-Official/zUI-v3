local pending_modals = {}
local modal_queue = {}
local active_modal = nil
local modal_sequence = 0
local previous_nui_focus = nil
local previous_keep_input = nil

local supported_input_types = {
    text = true,
    password = true,
    number = true,
    date = true,
    textarea = true,
    checkbox = true,
    colorpicker = true,
    select = true,
    range = true,
}

local function ValidateInputs(inputs)
    if type(inputs) ~= "table" then
        return error("zUI.ShowModal: 'inputs' must be an array.", 3)
    end

    local used_keys = {}

    for index = 1, #inputs do
        local input = inputs[index]

        if type(input) ~= "table" then
            return error(("zUI.ShowModal: input #%s must be a table."):format(index), 3)
        end

        if not supported_input_types[input.type] then
            return error(
                ("zUI.ShowModal: input #%s has unsupported type '%s'.")
                    :format(index, tostring(input.type)),
                3
            )
        end

        local key = input.key or input.name

        if type(key) ~= "string" or key == "" then
            return error(
                ("zUI.ShowModal: input #%s requires a non-empty 'key' or 'name'.")
                    :format(index),
                3
            )
        end

        if used_keys[key] then
            return error(("zUI.ShowModal: input key '%s' is duplicated."):format(key), 3)
        end

        used_keys[key] = true
    end
end

local function NormalizeOptions(options)
    if type(options) == "string" then
        return {
            theme = options,
            styles = {},
        }
    end

    options = type(options) == "table" and options or {}

    local has_modal_options = options.Theme ~= nil
        or options.theme ~= nil
        or options.Styles ~= nil
        or options.styles ~= nil
        or options.Description ~= nil
        or options.description ~= nil
        or options.SubmitLabel ~= nil
        or options.submit_label ~= nil
        or options.CancelLabel ~= nil
        or options.cancel_label ~= nil
        or options.Closable ~= nil
        or options.closable ~= nil
        or options.Danger ~= nil

    return {
        theme = options.Theme or options.theme or CONFIG.default_theme,
        styles = options.Styles or options.styles or (has_modal_options and {} or options),
        description = options.Description or options.description,
        submit_label = options.SubmitLabel or options.submit_label or UTILS.T("common.submit"),
        cancel_label = options.CancelLabel or options.cancel_label or UTILS.T("common.cancel"),
        closable = options.Closable ~= false and options.closable ~= false,
        danger = options.Danger == true,
    }
end

local function ShowNextModal()
    if active_modal or #modal_queue == 0 then
        return
    end

    if UTILS.CancelKeybindCapture then UTILS.CancelKeybindCapture() end
    active_modal = table.remove(modal_queue, 1)
    if previous_nui_focus == nil then
        previous_nui_focus = IsNuiFocused()
        previous_keep_input = IsNuiFocusKeepingInput()
    end

    SetNuiFocus(true, true)
    SetNuiFocusKeepInput(false)

    SendNUIMessage({
        action = "zUIv3:webapp:modal:open",
        data = active_modal.payload,
    })
end

local function FinishModal(request_id, values)
    if not active_modal or active_modal.id ~= request_id then
        return false
    end

    local request = active_modal
    active_modal = nil
    pending_modals[request_id] = nil
    request.promise:resolve(values)

    if #modal_queue > 0 then
        ShowNextModal()
    else
        local restore_focus = previous_nui_focus == true
        local restore_keep_input = previous_keep_input == true
        previous_nui_focus = nil
        previous_keep_input = nil
        SetNuiFocus(restore_focus, restore_focus)
        SetNuiFocusKeepInput(restore_focus and restore_keep_input)
    end

    return true
end

RegisterNUICallback("zUIv3:webapp:modal:submit", function(data, cb)
    local accepted = data
        and type(data.request_id) == "string"
        and FinishModal(data.request_id, data.values or {})

    cb({ ok = accepted == true })
end)

RegisterNUICallback("zUIv3:webapp:modal:cancel", function(data, cb)
    local accepted = data
        and type(data.request_id) == "string"
        and FinishModal(data.request_id, nil)

    cb({ ok = accepted == true })
end)

function UTILS.CancelAllModals()
    local requests = pending_modals
    local current = active_modal
    pending_modals = {}
    modal_queue = {}
    active_modal = nil
    previous_nui_focus = nil
    previous_keep_input = nil

    if current then
        SendNUIMessage({
            action = "zUIv3:webapp:modal:close",
            data = { request_id = current.id },
        })
    end

    for _, request in pairs(requests) do
        request.promise:resolve(nil)
    end
end

function UTILS.IsModalOpen()
    return active_modal ~= nil
end

---@param title string
---@param inputs table
---@param options string | table | nil
---@return table | nil
function zUI.ShowModal(title, inputs, options)
    assert(type(title) == "string", "zUI.ShowModal: 'title' must be a string.")
    assert(type(inputs) == "table", "zUI.ShowModal: 'inputs' must be an array.")
    assert(options == nil or type(options) == "string" or type(options) == "table", "zUI.ShowModal: 'options' must be a string, table, or nil.")

    if UTILS.ClosingAll then return nil end

    ValidateInputs(inputs)

    local normalized_options = NormalizeOptions(options)
    local selected_theme = zUI.GetTheme(normalized_options.theme)

    if not selected_theme.modal then
        return error(
            ("zUI.ShowModal: theme '%s' does not define a modal theme.")
                :format(normalized_options.theme),
            2
        )
    end

    local resource = GetInvokingResource() or GetCurrentResourceName()
    modal_sequence += 1

    local request_id = ("zUI.ModalIdentifier@%s#%s"):format(resource, modal_sequence)
    local request_promise = promise.new()
    local request = {
        id = request_id,
        resource = resource,
        promise = request_promise,
        payload = {
            request_id = request_id,
            title = title,
            description = normalized_options.description,
            inputs = inputs,
            submit_label = normalized_options.submit_label,
            cancel_label = normalized_options.cancel_label,
            closable = normalized_options.closable,
            danger = normalized_options.danger,
            theme = selected_theme.modal,
            styles = normalized_options.styles,
        },
    }

    pending_modals[request_id] = request
    modal_queue[#modal_queue + 1] = request
    ShowNextModal()

    return Citizen.Await(request_promise)
end

---@param title string
---@param description string | nil
---@param options table | nil
---@return boolean
function zUI.Confirm(title, description, options)
    assert(type(title) == "string", "zUI.Confirm: 'title' must be a string.")
    assert(description == nil or type(description) == "string", "zUI.Confirm: 'description' must be a string or nil.")
    assert(options == nil or type(options) == "table", "zUI.Confirm: 'options' must be a table or nil.")

    options = options or {}

    local result = zUI.ShowModal(title, {}, {
        Description = description,
        SubmitLabel = options.ConfirmLabel or options.confirm_label or UTILS.T("common.confirm"),
        CancelLabel = options.CancelLabel or options.cancel_label or UTILS.T("common.cancel"),
        Theme = options.Theme or options.theme or CONFIG.default_theme,
        Styles = options.Styles or options.styles,
        Closable = options.Closable ~= false and options.closable ~= false,
        Danger = options.Danger == true or options.danger == true,
    })

    return result ~= nil
end

AddEventHandler("onClientResourceStop", function(resource)
    if resource == GetCurrentResourceName() then
        return
    end

    for index = #modal_queue, 1, -1 do
        local request = modal_queue[index]

        if request.resource == resource then
            pending_modals[request.id] = nil
            table.remove(modal_queue, index)
            request.promise:resolve(nil)
        end
    end

    if active_modal and active_modal.resource == resource then
        local request_id = active_modal.id

        SendNUIMessage({
            action = "zUIv3:webapp:modal:close",
            data = { request_id = request_id },
        })

        FinishModal(request_id, nil)
    end
end)
