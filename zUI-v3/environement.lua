local current_environment = nil

function UTILS.GetEnvironment()
    return current_environment
end

function UTILS.WithEnvironment(environment, manager)
    local previous_environment = current_environment

    current_environment = environment

    local result = table.pack(xpcall(manager, debug.traceback))

    current_environment = previous_environment

    if not result[1] then
        error(result[2], 0)
    end

    return table.unpack(result, 2, result.n)
end
