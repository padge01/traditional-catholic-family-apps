function validPointer(pointer as dynamic, current as integer) as boolean
    if type(pointer) <> "roAssociativeArray" then return false
    for each key in ["bytes", "revision"]
        kind = lcase(type(pointer[key]))
        if kind <> "integer" and kind <> "roint" and kind <> "rointeger" then return false
    end for
    if pointer.revision <= current or pointer.bytes < 1 or pointer.bytes > 2097152 then return false
    if GetInterface(pointer.sha256, "ifString") = invalid then return false
    return CreateObject("roRegex", "^[a-f0-9]{64}$", "").isMatch(pointer.sha256)
end function

function validBook(path as string, book as dynamic) as boolean
    if type(book) <> "roArray" and type(book) <> "roAssociativeArray" then return false
    if book.count() = 0 then return false
    if left(path, 17) = "content/calendar/"
        if type(book) <> "roAssociativeArray" or book.count() < 365 or book.count() > 366 then return false
        for each date in book
            if type(book[date]) <> "roAssociativeArray" then return false
            if left(date, 4) <> mid(path, 18, 4) or book[date].date <> date then return false
        end for
        return true
    end if
    if path = "content/pictures.json" or path = "content/hashes.json" then return type(book) = "roAssociativeArray"
    if path = "content/stories.json" or path = "content/orders.json"
        if type(book) <> "roAssociativeArray" then return false
        if path = "content/stories.json" then return type(book.seasons) = "roAssociativeArray" and type(book.feasts) = "roAssociativeArray"
        return type(book.dates) = "roAssociativeArray" and type(book.orders) = "roArray" and type(book.pages) = "roArray"
    end if
    if type(book) <> "roArray" then return false
    for each entry in book
        if path = "meditations.json"
            if GetInterface(entry, "ifString") = invalid then return false
        else
            if type(entry) <> "roAssociativeArray" then return false
            if GetInterface(entry.title, "ifString") = invalid then return false
        end if
    end for
    return true
end function

function decodeEdition(body as string, baseline as string, revision as integer) as dynamic
    patch = ParseJson(body)
    if type(patch) <> "roAssociativeArray" then return invalid
    if patch.platform <> "roku" or patch.baseline <> baseline or patch.revision <> revision then return invalid
    if GetInterface(patch.version, "ifString") = invalid then return invalid
    if not CreateObject("roRegex", "^[a-f0-9]{16}$", "").isMatch(patch.version) then return invalid
    if type(patch.files) <> "roAssociativeArray" then return invalid
    allowed = CreateObject("roRegex", "^(meditations|content/(calendar/[0-9]{4}|after-[0-9]{1,2}-(easter|ordinary)|easter|ordinary|joyful|sorrowful|glorious|jesse|credits|readings|hashes|orders|pictures|stories))\.json$", "")
    for each path in patch.files
        if not allowed.isMatch(path) then return invalid
        if GetInterface(patch.files[path], "ifString") = invalid then return invalid
        if not validBook(path, ParseJson(patch.files[path])) then return invalid
    end for
    return { version: patch.version, revision: revision, files: patch.files }
end function
