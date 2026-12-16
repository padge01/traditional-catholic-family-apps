' Where a connected edition's book can be: the site's current copy, then the edition's own folder.
function bookSources(root as string, base as string, path as string) as object
    return [root + "/" + path, base + "/" + path]
end function

function openBook(request as object) as dynamic
    day = request.day
    section = request.section
    if section = "Rosary"
        entries = packaged(request.mysteries)
        ending = packaged(day.ending)
        for each prayer in ending
            prayer.art = entries[entries.count() - 1].art
            prayer.credit = entries[entries.count() - 1].credit
            entries.push(prayer)
        end for
        return { entries: entries }
    else if section = "Prayers"
        return { entries: packaged(day.prayerBook) }
    else if section = "Jesse Tree"
        return { entries: packaged("jesse") }
    else if section = "Recording credits" and request.base <> ""
        return { entries: packaged("credits") }
    else if section = "Gospel"
        texts = packaged("readings")
        entries = []
        if day.gospel <> invalid
            entries.push(texts[day.gospel])
        else
            entries.push({ title: "Gospel", en: "No verified Gospel is available for this date." })
        end if
        if day.collect <> invalid then entries.push(texts[day.collect])
        return { entries: entries }
    end if
    if section = "Mass" and day.mass = invalid then return { message: "No verified Mass is linked to this date." }
    if request.base = "" then return { message: "This book requires the connected edition of Oremus." }
    m.base = request.base
    m.root = request.root
    m.hashes = packaged("hashes")
    if section = "Divine Office"
        month = download("content/office/" + left(day.date, 7) + ".json")
        if month = invalid then return invalid
        books = []
        for each name in month.common
            book = download("content/office/" + name + ".json")
            if book = invalid then return invalid
            books.push(book)
        end for
        return officeBook(month, books, day.date, request.hour)
    else if request.full
        return fullOrder(packaged("orders"), day.date, request.form, download)
    end if
    missal = download("content/missal/" + day.mass + ".json")
    if missal = invalid then return invalid
    return massBook(missal.masses[request.form].parts)
end function
