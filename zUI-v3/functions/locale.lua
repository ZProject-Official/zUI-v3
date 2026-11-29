local FALLBACK <const> = "fr"
local loaded = {}
local current_locale = nil

local function LoadLocale(locale)
    if loaded[locale] then return loaded[locale] end
    local raw = LoadResourceFile(CACHE["resource"], ("locales/%s.json"):format(locale))
    if not raw then return nil end
    local ok, data = pcall(json.decode, raw)
    if not ok or type(data) ~= "table" then
        print(("^1[zUI] locales/%s.json is not valid JSON.^7"):format(locale))
        return nil
    end
    loaded[locale] = data
    return data
end

---@param key string
---@param vars table|nil `{name}` placeholders.
---@return string
function UTILS.T(key, vars)
    local strings = LoadLocale(current_locale or CONFIG.locale or FALLBACK) or {}
    local template = strings[key] or (LoadLocale(FALLBACK) or {})[key] or key
    if vars then
        template = template:gsub("{(%w+)}", function(name)
            return vars[name] ~= nil and tostring(vars[name]) or nil
        end)
    end
    return template
end

function UTILS.SendLocale()
    local locale = current_locale or CONFIG.locale or FALLBACK
    SendNUIMessage({
        action = "zUIv3:webapp:set_locale",
        data = { locale = locale, strings = LoadLocale(locale) or {} },
    })
end

---@param locale string e.g. "fr", "en". Must match a file in zUI-v3/locales.
function zUI.SetLocale(locale)
    assert(type(locale) == "string" and locale ~= "", "zUI.SetLocale: 'locale' must be a non-empty string.")
    if not LoadLocale(locale) then
        return error(("zUI.SetLocale: locales/%s.json does not exist."):format(locale), 2)
    end
    current_locale = locale
    UTILS.SendLocale()
    UTILS.Emit("locale:change", { locale = locale })
end

---@return string
function zUI.GetLocale()
    return current_locale or CONFIG.locale or FALLBACK
end

---@param key string
---@param vars table|nil
---@return string
function zUI.T(key, vars)
    assert(type(key) == "string", "zUI.T: 'key' must be a string.")
    return UTILS.T(key, vars)
end
