sub cancelBook()
    if m.bookTask = invalid then return
    m.bookTask.unobserveField("result")
    m.bookTask.control = "stop"
    m.bookTask = invalid
end sub

sub startBook(section as string)
    stopDevotion()
    cancelCalendar()
    m.section = section
    m.language = "en"
    m.full = false
    m.form = m.day.form
    m.hour = 1
    m.setIndex = 0
    for index = 0 to m.config.sets.count() - 1
        if m.config.sets[index].id = m.day.rosary then m.setIndex = index
    end for
    first = 0
    if section = "Jesse Tree" and m.day.jesse <> invalid then first = m.day.jesse - 1
    requestBook(first)
end sub

sub requestBook(first as integer)
    cancelBook()
    m.entry = first
    m.book = invalid
    m.family = false
    m.mysteries = m.config.sets[m.setIndex]
    renderBook()
    m.bookTask = CreateObject("roSGNode", "BookTask")
    m.bookTask.request = {
        base: m.config.base, root: m.config.root, day: m.day, section: m.section, form: m.form, full: m.full
        hour: m.config.hours[m.hour].id, mysteries: m.mysteries.id
    }
    m.bookTask.observeField("result", "bookLoaded")
    m.bookTask.control = "run"
end sub

sub bookLoaded(event as object)
    if m.bookTask = invalid then return
    if not event.getRoSGNode().isSameNode(m.bookTask) then return
    m.book = event.getData()
    m.bookTask = invalid
    renderBook()
end sub

function bookLabel() as string
    if m.section = "Divine Office" then return "Office · " + m.config.hours[m.hour].name
    if m.section = "Rosary" then return m.mysteries.name
    if m.section = "Mass"
        if m.full then return "Full Mass"
        return "Mass · Propers"
    end if
    return m.section
end function

sub renderBook()
    setView("reader")
    m.labels.heading.text = bookLabel()
    m.labels.context.text = m.day.longDate
    m.labels.chapter.text = "Loading…"
    m.labels.body.text = ""
    m.illustration.visible = false
    if m.book = invalid then return
    if m.book.message <> invalid
        m.labels.chapter.text = m.day.name
        m.labels.body.text = m.book.message
        if m.book.retry = true then m.labels.controls.text = "OK: Retry     Back: Today"
        return
    end if
    m.illustration.visible = true
    current = m.book.entries[m.entry]
    m.frame.visible = current.art <> invalid or m.art <> invalid
    if current.art <> invalid
        showPainting(m.config.sizes[current.art])
        m.labels.artTitle.text = current.caption
        m.labels.artist.text = current.credit
    else if m.art <> invalid
        showPainting(m.art)
        m.labels.artTitle.text = m.art.title
        m.labels.artist.text = m.art.by
    end if
    total = m.book.entries.count()
    position = (m.entry + 1).toStr() + " / " + total.toStr()
    language = ""
    for each option in m.config.languages
        if m.language = option.value then language = option.label
    end for
    m.labels.context.text = m.day.date + "     ·     " + language + "     ·     " + position
    if m.section = "Mass"
        if m.day.forms.count() > 1 then m.labels.context.text += "     ·     " + m.day.forms[m.form]
    end if
    m.labels.chapter.text = current.title
    text = readingText(current, m.language)
    gap = chr(10) + chr(10)
    if m.book.caption <> invalid then text = m.book.caption + gap + text
    if current.intro = true
        point = m.day.points[m.setIndex][current.mystery]
        text = "Meditation: " + m.config.meditations[point] + gap + text
    end if
    if m.family
        text = current.family
        if current.intro = true and m.day.children <> invalid
            text = m.config.meditations[m.day.children[m.setIndex][current.mystery]] + gap + text
        end if
    end if
    if current.credit <> invalid then text += gap + current.credit
    m.labels.body.text = text
    if m.entry > 0 then m.labels.previous.text = "< Previous"
    if m.entry + 1 < total
        m.labels.next.text = "Next >"
    else
        m.labels.next.text = "OK: Finish"
    end if
    hint = "Up / Down: Read     *: Options     Back: Today"
    if m.config.base <> "" and current.at <> invalid then hint = "Play: Sung Rosary     " + hint
    if current.bells = true then hint = "Play: Bells     " + hint
    m.labels.controls.text = hint
    m.labels.body.setFocus(true)
end sub

sub readerOptions()
    current = m.book.entries[m.entry]
    options = [{ label: "Jump to…", action: "jump" }]
    if m.section = "Mass"
        label = "Read the full Mass"
        if m.full then label = "Read the propers"
        options.push({ label: label, action: "order" })
        if m.day.forms.count() > 1
            for form = 0 to m.day.forms.count() - 1
                options.push({ label: m.day.forms[form], action: "form", value: form })
            end for
        end if
    else if m.section = "Divine Office"
        for hour = 0 to m.config.hours.count() - 1
            row = m.config.hours[hour]
            options.push({ label: row.name + " · " + row.latin + " · " + row.when, action: "hour", value: hour })
        end for
    else if m.section = "Rosary"
        for index = 0 to m.config.sets.count() - 1
            options.push({ label: m.config.sets[index].name, action: "set", value: index })
        end for
    else if m.section = "Gospel" and m.day.mass <> invalid and m.config.base <> ""
        options.push({ label: "Read this Mass", action: "section", value: "Mass" })
    end if
    if current.la <> invalid
        for each language in m.config.languages
            if language.value <> "ga" or m.section = "Prayers" or m.section = "Rosary"
                options.push({ label: language.label, action: "language", value: language.value })
            end if
        end for
    end if
    if current.family <> invalid
        label = "Family notes"
        if m.family then label = "Return to prayer"
        options.push({ label: label, action: "notes" })
    end if
    if current.at <> invalid
        for index = 0 to m.config.voices.count() - 1
            voice = m.config.voices[index]
            options.push({ label: "Play sung Rosary · " + voice.label + " · " + voice.detail, action: "voice", value: index })
        end for
    end if
    if current.bells = true then options.push({ label: "Ring / pause bells", action: "audio" })
    options.push({ label: "Switch Day / Evening", action: "theme" })
    options.push({ label: "Sections", action: "sections" })
    listChoices(bookLabel(), options, 0)
end sub

sub chooseReader(action as string, value as dynamic)
    if action = "jump"
        jumps = []
        selected = 0
        group = ""
        for index = 0 to m.book.entries.count() - 1
            row = m.book.entries[index]
            if row.group = invalid or row.group <> group
                label = row.title
                if row.jump <> invalid then label = row.jump
                if row.intro = true then label += " · " + row.caption
                if index <= m.entry then selected = jumps.count()
                jumps.push({ label: label, action: "entry", value: index })
                group = row.group
            end if
        end for
        listChoices("Jump to", jumps, selected)
    else if action = "entry"
        moveTo(value)
    else if action = "language" or action = "notes" or action = "theme" or action = "audio" or action = "voice"
        if action = "language"
            m.language = value
            m.family = false
        end if
        if action = "notes" then m.family = not m.family
        if action = "theme"
            m.mode = 1 - m.mode
            applyTheme()
        end if
        if action = "audio"
            m.family = false
            playReader()
        end if
        if action = "voice"
            m.family = false
            if value <> m.voice then stopDevotion()
            m.voice = value
            playReader()
        end if
        renderBook()
    else
        stopDevotion()
        if action = "order" then m.full = not m.full
        if action = "form" then m.form = value
        if action = "hour" then m.hour = value
        if action = "set" then m.setIndex = value
        requestBook(0)
    end if
end sub

sub moveTo(index as integer)
    if index < 0 or index >= m.book.entries.count() then return
    stopDevotion()
    m.entry = index
    m.family = false
    renderBook()
end sub

function readerKey(key as string) as boolean
    if key = "back"
        if m.family
            m.family = false
            renderBook()
        else
            openToday(m.index)
        end if
    else if m.book = invalid
        return false
    else if m.book.message <> invalid
        if key = "OK" and m.book.retry = true then requestBook(m.entry)
    else if key = "options"
        if m.active = "rosary" and m.audio.state = "playing" then m.audio.control = "pause"
        readerOptions()
    else if key = "play"
        if m.family
            m.family = false
            renderBook()
        end if
        playReader()
    else if key = "left"
        moveTo(m.entry - 1)
    else if key = "OK" and m.entry + 1 = m.book.entries.count()
        openToday(m.index)
    else if key = "right" or key = "OK"
        moveTo(m.entry + 1)
    else
        return false
    end if
    return true
end function
