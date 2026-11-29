---@param uid string
---@return string | nil
function UTILS.GetResourceFromUid(uid)
    if type(uid) ~= "string" then
        return nil
    end

    return uid:match("^zUI%.MenuIdentifier@([^#]+)#%d+$")
        or uid:match("^zUI%.SubMenuIdentifier@([^#]+)#%d+$")
        or uid:match("^zUI%.ContextIdentifier@([^#]+)#%d+$")
end
