CACHE["themes"] = {}

local SECTIONS <const> = { "menu", "context", "info", "help", "modal", "notifications", "radial", "skillcheck", "interaction" }
local loading = {}

local function IsArray(value)
    return type(value) == "table" and (next(value) == nil or value[1] ~= nil)
end

local function DeepMerge(base, override)
    local result = {}
    for key, value in pairs(base) do
        result[key] = type(value) == "table" and DeepMerge(value, {}) or value
    end
    for key, value in pairs(override) do
        if type(value) == "table" and type(result[key]) == "table" and not IsArray(value) and not IsArray(result[key]) then
            result[key] = DeepMerge(result[key], value)
        elseif type(value) == "table" then
            result[key] = DeepMerge(value, {})
        else
            result[key] = value
        end
    end
    return result
end

local function LoadTheme(name, level)
    if CACHE["themes"][name] then
        return CACHE["themes"][name]
    end
    if loading[name] then
        error(("zUI.GetTheme: circular 'extends' detected on theme '%s'."):format(name), level)
    end
    local theme = LoadResourceFile(CACHE["resource"], ("themes/%s.json"):format(name))
    if not theme then
        error(("zUI.GetTheme: theme '%s' could not be found."):format(name), level)
    end
    local ok, data = pcall(json.decode, theme)
    if not ok or type(data) ~= "table" then
        error(("zUI.GetTheme: failed to decode theme '%s'."):format(name), level)
    end

    local parent_name = data.extends
    data.extends = nil
    if parent_name ~= nil then
        assert(type(parent_name) == "string" and parent_name ~= "",
            ("zUI.GetTheme: 'extends' in theme '%s' must be a theme name."):format(name))
        loading[name] = true
        local loaded, parent = pcall(LoadTheme, parent_name, level + 1)
        loading[name] = nil
        if not loaded then error(parent, 0) end
        data = DeepMerge(parent, data)
    end

    local has_section = false
    for _, section in ipairs(SECTIONS) do
        if data[section] ~= nil then
            assert(type(data[section]) == "table", ("zUI.GetTheme: invalid '%s' section in theme '%s'."):format(section, name))
            has_section = true
        end
    end
    assert(has_section, ("zUI.GetTheme: theme '%s' has no UI sections."):format(name))
    CACHE["themes"][name] = data
    return data
end

---@param name string
---@return table
function zUI.GetTheme(name)
    assert(type(name) == "string" and name ~= "", "zUI.GetTheme: 'name' must be a non-empty string.")
    return LoadTheme(name, 3)
end
