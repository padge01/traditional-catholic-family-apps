function fixture(name as string) as dynamic
    return ParseJson(ReadAsciiFile("pkg:/" + name + ".json"))
end function

sub focusStub(enabled as boolean)
    m.focused = enabled
end sub

function nodeStub(id as string) as object
    if m[id] = invalid then m[id] = {}
    return m[id]
end function

function selectedIndex() as integer
    return m.index
end function

sub pick(action as string, value as dynamic)
    for index = 0 to m.options.count() - 1
        item = m.options[index]
        if item.action = action and item.value = value
            choose({ index: index, getData: selectedIndex })
            return
        end if
    end for
    print "Missing option: " + action
end sub

sub main()
    m.config = fixture("config")
    m.dates = m.config.dates
    m.tracks = m.config.tracks
    m.mode = 0
    m.today = "2026-12-25"
    m.todayIndex = dateIndex(m.dates, m.today)
    m.task = { year: "2026" }
    m.data = { days: fixture("content/calendar/2026"), stories: fixture("content/stories"), pictures: fixture("content/pictures") }
    m.top = { setFocus: focusStub, findNode: nodeStub }
    m.audio = {}
    m.active = ""
    m.voice = 0
    m.labels = {}
    for each id in ["previous", "next", "controls", "status", "heading", "date", "season", "feast", "rank", "comms", "artTitle", "artist", "section", "reading", "pickeddate", "pickedfeast", "pickedrank", "body", "chapter", "context"]
        m.labels[id] = { setFocus: focusStub }
    end for
    for each id in ["choices", "reader", "illustration", "page", "calendar", "grid", "frame", "painting"]
        m[id] = { setFocus: focusStub }
    end for
    openToday(m.todayIndex)
    onKeyEvent("right", true)
    print m.day.date
    onKeyEvent("back", true)
    print m.day.date
    onKeyEvent("OK", true)
    print m.labels.section.text
    onKeyEvent("back", true)
    print m.labels.section.text
    onKeyEvent("up", true)
    print m.menu
    pick("section", "Calendar")
    print m.section
    print m.labels.heading.text
    print m.labels.pickeddate.text
    openDate({ index: m.todayIndex - m.gridStart - 1, getData: selectedIndex })
    print m.day.date
    print m.section
    m.section = "Rosary"
    m.mysteries = m.config.sets[0]
    m.setIndex = 0
    m.language = "en"
    m.book = { entries: fixture("content/joyful") }
    moveTo(6)
    print m.labels.chapter.text
    onKeyEvent("options", true)
    for each item in m.options
        if item.action = "notes" then print item.label
    end for
    pick("notes", invalid)
    child = m.config.meditations[m.day.children[0][m.book.entries[6].mystery]]
    print (m.labels.body.text.instr(child) = 0 and m.labels.body.text.instr(m.book.entries[6].family) > 0).toStr()
    onKeyEvent("back", true)
    print m.family.toStr()
    onKeyEvent("OK", true)
    print m.labels.chapter.text
    m.config.base = "fixture/0123456789abcdef"
    m.config.root = "fixture"
    m.config.voices = [
        { label: "Verbum Gloriae", detail: "Gregorian · Latin", files: { joyful: "media/sounds/rosary-joyful.m4a" } },
        { label: "Gregorian Chant", detail: "Latin · Monastic Choir", files: { joyful: "media/sounds/rosary-gregorian.m4a" } }
    ]
    m.book.entries[7].at = [70, 95]
    onKeyEvent("options", true)
    for each item in m.options
        if item.action = "voice" then print item.label
    end for
    onKeyEvent("back", true)
    onKeyEvent("play", true)
    m.audio.state = "playing"
    audioChanged()
    print m.audio.seek.toStr()
    print m.audio.content.url.mid(8)
    print m.audio.content.streamFormat
    m.audio.position = 0
    followPrayer()
    print m.labels.chapter.text
    onKeyEvent("play", true)
    print m.audio.control
    for index = 0 to m.book.entries.count() - 1
        m.book.entries[index].at = [index * 10, index * 20]
    end for
    m.audio.position = 80
    followPrayer()
    print m.labels.chapter.text
    onKeyEvent("left", true)
    print m.audio.control
    print m.labels.chapter.text
    m.audio.state = "stopped"
    onKeyEvent("options", true)
    pick("voice", 1)
    m.audio.state = "playing"
    audioChanged()
    print m.audio.seek.toStr()
    print m.audio.content.url.mid(8)
    print m.labels.status.text
    m.audio.position = 170
    followPrayer()
    print m.labels.chapter.text
    moveTo(7)
    print m.labels.chapter.text
    onKeyEvent("back", true)
    print m.section
    print m.day.date
end sub
