function packaged(name as string) as dynamic
    return ParseJson(ReadAsciiFile("pkg:/books/" + name + ".json"))
end function

function download(path as string) as dynamic
    if m.fail = true or path = m.blocked then return invalid
    if m.cache[path] = invalid then m.cache[path] = ParseJson(ReadAsciiFile("pkg:/" + path))
    return m.cache[path]
end function

sub printEntries(entries as object)
    print entries.count().toStr()
    for each entry in entries
        print entry.title
        print entry.en.replace(chr(10), chr(30))
        if entry.la <> invalid then print entry.la.replace(chr(10), chr(30))
    end for
end sub

sub main()
    days = packaged("calendar/2026")
    m.cache = {}
    print bookSources("site", "site/0123456789abcdef", "content/office/2026-12.json").join(" ")
    ' Every Ordo date now links a Mass, so a made-up day checks the guard for one that does not.
    request = { section: "Mass", day: { date: "2026-02-05" }, base: "fixture", full: false, form: 0 }
    print openBook(request).message
    request.day = days["2026-12-25"]
    request.base = ""
    print openBook(request).message
    request.section = "Rosary"
    request.mysteries = "joyful"
    rosary = openBook(request).entries
    print rosary[0].ga.split(chr(10))[0]
    print rosary[rosary.count() - 1].title
    print stepAt([{ at: [0, 0] }, { at: [23.5, 40] }, { at: [60, 90] }, {}], 23.25, 0).toStr()
    print stepAt([{ at: [0, 0] }, { at: [23.5, 40] }, { at: [60, 90] }, {}], 190, 0).toStr()
    print stepAt([{ at: [0, 0] }, { at: [23.5, 40] }, { at: [60, 90] }, {}], 60, 1).toStr()
    request.section = "Gospel"
    printEntries(openBook(request).entries)
    request.section = "Jesse Tree"
    print openBook(request).entries[24].title
    request.section = "Prayers"
    print openBook(request).entries[0].title
    request.section = "Mass"
    request.base = "fixture"
    m.fail = true
    print (openBook(request) = invalid).toStr()
    m.fail = false
    request.full = true
    orders = packaged("orders")
    first = orders.orders[orders.dates[request.day.date]].masses[0].parts[0]
    m.blocked = "content/full-mass/" + orders.pages[int(first / orders.pageSize)] + ".json"
    print (openBook(request) = invalid).toStr()
    m.blocked = invalid
    for each full in [false, true]
        request.full = full
        for form = 0 to 2
            request.form = form
            printEntries(openBook(request).entries)
        end for
    end for
    request.section = "Divine Office"
    request.hour = "lauds"
    month = download("content/office/2026-12.json")
    m.blocked = "content/office/" + month.common[month.common.count() - 1] + ".json"
    print (openBook(request) = invalid).toStr()
    m.blocked = invalid
    for each hour in ["matins", "lauds", "prime", "terce", "sext", "none", "vespers", "compline"]
        request.hour = hour
        office = openBook(request)
        print office.caption
        printEntries(office.entries)
    end for
end sub
