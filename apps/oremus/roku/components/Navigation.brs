sub setView(view as string)
    m.top.setFocus(true)
    m.page.visible = view = "Today"
    m.reader.visible = view = "reader"
    m.illustration.visible = m.page.visible or m.reader.visible
    m.choices.visible = view = "menu"
    m.calendar.visible = view = "Calendar"
    m.menu = ""
    m.labels.previous.text = ""
    m.labels.next.text = ""
    m.labels.controls.text = "Back: Today"
    showAudioStatus()
end sub

sub openToday(index as integer)
    cancelBook()
    cancelCalendar()
    stopDevotion()
    m.section = "Today"
    m.book = invalid
    setView("Today")
    selectDate(index)
end sub

sub showControls()
    if m.data = invalid then return
    m.labels.heading.text = "Today"
    if m.index <> m.todayIndex then m.labels.heading.text = "Calendar"
    showAudioStatus()
    m.labels.previous.text = "< Yesterday"
    m.labels.next.text = "Tomorrow >"
    if m.index = 0 then m.labels.previous.text = ""
    if m.index = m.dates.count() - 1 then m.labels.next.text = ""
    hint = "Up: Sections     Down: Evening"
    if m.mode = 1 then hint = "Up: Sections     Down: Day"
    if m.index <> m.todayIndex then hint += "     Back: Today"
    m.labels.section.text = "Story"
    m.labels.reading.text = m.story
    if m.art <> invalid
        if m.detail
            m.labels.section.text = "Look closely"
            m.labels.reading.text = m.art.note
            if m.art.note = "" then m.labels.reading.text = m.art.caption
            hint = "OK: Story     " + hint
        else
            hint = "OK: Look closely     " + hint
        end if
    end if
    m.labels.controls.text = hint
end sub

sub listChoices(title as string, options as object, selected as integer)
    setView("menu")
    m.menu = title
    m.options = options
    m.labels.heading.text = title
    m.labels.controls.text = "Up / Down: Choose     OK: Select     Back: Return"
    content = CreateObject("roSGNode", "ContentNode")
    for each option in options
        content.createChild("ContentNode").title = "   " + option.label
    end for
    m.choices.content = content
    m.choices.jumpToItem = selected
    m.choices.setFocus(true)
end sub

sub sections()
    options = []
    selected = 0
    for each title in ["Today", "Rosary", "Mass", "Divine Office", "Prayers", "Calendar", "Jesse Tree", "Gospel"]
        label = title
        if title = m.section then selected = options.count()
        if title = "Gospel" then label = "Gospel and Collect"
        if title = "Jesse Tree" and m.day.jesse <> invalid then label += " · Day " + m.day.jesse.toStr()
        if (title = "Mass" or title = "Divine Office") and m.config.base = "" then label += " · Connected edition"
        options.push({ label: label, action: "section", value: title })
    end for
    if m.tracks.count() > 0
        options.push({ label: "Chant", action: "chant" })
        options.push({ label: "Recording credits", action: "section", value: "Recording credits" })
    end if
    listChoices("Sections", options, selected)
end sub

sub returnToView()
    if m.section = "Today"
        setView("Today")
        showControls()
    else if m.section = "Calendar"
        showMonth(m.month, m.calendarIndex)
    else
        renderBook()
    end if
end sub

sub choose(event as object)
    if m.menu = "" then return
    option = m.options[event.getData()]
    action = option.action
    value = option.value
    if action = "section"
        if value = "Today"
            openToday(m.index)
        else if value = "Calendar"
            stopDevotion()
            m.section = value
            showMonth(m.day.monthIndex, m.index)
        else
            startBook(value)
        end if
    else if action = "month"
        showMonth(value, m.config.months[value].start)
    else if action = "chant"
        options = []
        for each track in m.tracks
            options.push({ label: track.label + " · " + track.subtitle, action: "track", value: options.count() })
        end for
        listChoices("Chant", options, m.track)
    else if action = "track"
        m.track = value
        playChant()
        returnToView()
    else if action = "sections"
        sections()
    else
        chooseReader(action, value)
    end if
end sub

sub cancelCalendar()
    m.calendarData = invalid
    if m.calendarTask = invalid then return
    m.calendarTask.unobserveField("snapshot")
    m.calendarTask.control = "stop"
    m.calendarTask = invalid
end sub

sub showMonth(monthIndex as integer, selected as integer)
    if monthIndex < 0 or monthIndex >= m.config.months.count() then return
    setView("Calendar")
    cancelCalendar()
    m.month = monthIndex
    month = m.config.months[monthIndex]
    m.labels.heading.text = month.title
    if monthIndex > 0 then m.labels.previous.text = "Rew: Previous month"
    if monthIndex + 1 < m.config.months.count() then m.labels.next.text = "Next month: Fwd"
    m.labels.controls.text = "OK: Open day     *: Months     Back: Return"
    theme = m.config.themes[m.mode]
    content = CreateObject("roSGNode", "ContentNode")
    m.gridStart = month.start - month.weekday
    for slot = 0 to 41
        index = m.gridStart + slot
        item = content.createChild("ContentNode")
        ink = theme.foreground
        if index >= 0 and index < m.dates.count()
            iso = m.dates[index]
            item.title = right(iso, 2)
            if index < month.start or index >= month.start + month.count
                item.title = mid(iso, 6, 2) + "/" + right(iso, 2)
                ink = theme["muted-foreground"]
            else if iso = m.today
                item.title += "*"
            end if
        else
            item.title = "–"
        end if
        item.addFields({ ink: ink, selectedInk: theme["primary-foreground"] })
    end for
    m.calendarData = m.data.days
    year = left(m.dates[month.start], 4)
    if year <> left(m.day.date, 4)
        m.calendarTask = CreateObject("roSGNode", "ContentTask")
        m.calendarTask.year = year
        m.calendarTask.observeField("snapshot", "monthLoaded")
        m.calendarTask.control = "run"
    end if
    m.grid.content = content
    m.grid.jumpToItem = selected - m.gridStart
    m.grid.setFocus(true)
    displayDate(selected)
end sub

sub monthLoaded(event as object)
    if m.calendarTask = invalid then return
    if not event.getRoSGNode().isSameNode(m.calendarTask) then return
    m.calendarData = event.getData().days
    displayDate(m.calendarIndex)
end sub

sub previewDate(event as object)
    if m.calendar.visible then displayDate(m.gridStart + event.getData())
end sub

sub displayDate(index as integer)
    m.calendarIndex = index
    m.top.findNode("ribbon").visible = false
    m.labels.pickedrank.text = ""
    m.labels.pickedfeast.text = ""
    m.labels.pickeddate.text = "Outside 2026–2040"
    if index < 0 or index >= m.dates.count() then return
    iso = m.dates[index]
    m.labels.pickeddate.text = iso
    day = m.calendarData[iso]
    if day = invalid then return
    m.top.findNode("ribbon").color = m.config.swatches[day.color]
    m.top.findNode("ribbon").visible = true
    m.labels.pickeddate.text = day.longDate
    m.labels.pickedfeast.text = day.name
    m.labels.pickedrank.text = rankFor(day, m.config)
    if iso = m.today then m.labels.pickedrank.text = "* Today · " + m.labels.pickedrank.text
end sub

sub openDate(event as object)
    index = m.gridStart + event.getData()
    if index >= 0 and index < m.dates.count() then openToday(index)
end sub

function onKeyEvent(key as string, press as boolean) as boolean
    if not press or m.data = invalid then return false
    if m.menu <> ""
        if key <> "back" then return false
        if m.menu = "Chant"
            sections()
        else if m.menu = "Jump to"
            readerOptions()
        else
            returnToView()
        end if
    else if m.section = "Calendar"
        if key = "back"
            openToday(m.index)
        else if key = "options"
            options = []
            for each month in m.config.months
                options.push({ label: month.title, action: "month", value: options.count() })
            end for
            listChoices("Months", options, m.month)
        else if key = "rewind" or key = "fastforward"
            target = m.month + 1
            if key = "rewind" then target = m.month - 1
            if target >= 0 and target < m.config.months.count() then showMonth(target, m.config.months[target].start)
        else
            return false
        end if
    else if m.section <> "Today"
        return readerKey(key)
    else if key = "left"
        selectDate(m.index - 1)
    else if key = "right"
        selectDate(m.index + 1)
    else if key = "up" or key = "options"
        sections()
    else if key = "play" and m.tracks.count() > 0
        playChant()
    else if key = "down"
        m.mode = 1 - m.mode
        applyTheme()
        showControls()
    else if key = "OK" and m.art <> invalid
        m.detail = not m.detail
        showControls()
    else if key = "back" and m.detail
        m.detail = false
        showControls()
    else if key = "back" and m.index <> m.todayIndex
        selectDate(m.todayIndex)
    else
        return false
    end if
    return true
end function
