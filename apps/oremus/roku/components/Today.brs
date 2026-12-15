sub init()
    m.config = ParseJson(ReadAsciiFile("pkg:/config.json"))
    m.dates = m.config.dates
    m.mode = 0
    m.tracks = m.config.tracks
    m.track = 0
    m.section = "Today"
    m.menu = ""
    m.active = ""
    m.voice = 0
    m.audioLabel = ""
    m.detail = false
    m.audio = m.top.findNode("chant")
    m.audio.observeField("state", "audioChanged")
    m.audio.observeField("position", "followPrayer")
    m.illustration = m.top.findNode("illustration")
    m.reader = m.top.findNode("reader")
    m.choices = m.top.findNode("choices")
    m.choices.observeField("itemSelected", "choose")
    m.calendar = m.top.findNode("calendar")
    m.grid = m.top.findNode("grid")
    m.grid.observeField("itemFocused", "previewDate")
    m.grid.observeField("itemSelected", "openDate")
    m.page = m.top.findNode("page")
    m.frame = m.top.findNode("frame")
    m.painting = m.top.findNode("painting")
    if m.config.base <> ""
        for each node in [m.painting, m.audio]
            agent = CreateObject("roHttpAgent")
            agent.setCertificatesFile("common:/certs/ca-bundle.crt")
            agent.initClientCertificates()
            node.setHttpAgent(agent)
        end for
    end if
    m.labels = {}
    sizes = { wordmark: 36, heading: 27, status: 20, date: 22, season: 20, feast: 39, rank: 19, comms: 18, section: 29, reading: 22, artTitle: 24, artist: 18, previous: 21, next: 21, controls: 20 }
    sizes.append({ chapter: 30, context: 20, body: 22, pickeddate: 22, pickedfeast: 34, pickedrank: 21 })
    for each id in sizes
        label = m.top.findNode(lcase(id))
        font = CreateObject("roSGNode", "Font")
        font.uri = "pkg:/assets/AlagardLectern.ttf"
        if sizes[id] >= 24 then font.uri = "pkg:/assets/Jacquard24.ttf"
        font.size = sizes[id]
        label.font = font
        m.labels[id] = label
    end for
    m.choices.font = m.labels.body.font
    m.choices.focusedFont = m.labels.body.font
    weekdayIndex = 0
    for each weekday in ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        label = m.top.findNode("weekdays").createChild("Label")
        label.translation = [96 * weekdayIndex, 0]
        label.width = 96
        label.horizAlign = "center"
        label.text = weekday
        label.font = m.labels.body.font
        m.labels[weekday] = label
        weekdayIndex++
    end for
    applyTheme()
    m.top.setFocus(true)
    if m.config.base <> ""
        m.updater = CreateObject("roSGNode", "UpdateTask")
        m.updater.base = m.config.base
        m.updater.observeField("edition", "editionReady")
        m.updater.control = "run"
    else
        startReader({})
    end if
end sub

sub editionReady(event as object)
    edition = event.getData()
    m.config.base = left(m.config.base, len(m.config.base) - 16) + edition.version
    if edition.files["meditations.json"] <> invalid then m.config.meditations = ParseJson(edition.files["meditations.json"])
    startReader(edition.files)
end sub

sub startReader(files as object)
    m.global.addFields({ oremusBooks: files })
    clock = m.top.findNode("clock")
    clock.observeField("fire", "tick")
    clock.control = "start"
    tick()
end sub

sub applyTheme()
    theme = m.config.themes[m.mode]
    m.top.backgroundUri = ""
    m.top.backgroundColor = theme.background
    for each id in m.labels
        m.labels[id].color = theme.foreground
    end for
    for each id in ["wordmark", "section", "rank", "heading", "chapter", "pickedrank"]
        m.labels[id].color = theme.rubric
    end for
    for each id in ["artist", "season", "comms", "status"]
        m.labels[id].color = theme["muted-foreground"]
    end for
    for each id in ["outer", "inner", "ribbonBorder", "separator", "underline", "headerRule", "footerRule", "bookrule"]
        m.top.findNode(id).color = theme.gold
    end for
    m.top.findNode("mount").color = theme.card
    m.top.findNode("inset").color = theme.card
    m.choices.color = theme.foreground
    m.choices.focusedColor = theme["primary-foreground"]
    m.choices.focusBitmapBlendColor = theme.primary
    m.grid.focusBitmapBlendColor = theme.primary
end sub

sub tick()
    now = CreateObject("roDateTime")
    now.toLocalTime()
    today = left(now.toISOString(), 10)
    if today = m.today then return
    follow = m.index = invalid or m.index = m.todayIndex
    m.today = today
    m.todayIndex = dateIndex(m.dates, today)
    if follow and m.section = "Today" and m.menu = "" then selectDate(m.todayIndex)
end sub

sub selectDate(index as integer)
    if index < 0 or index >= m.dates.count() then return
    m.index = index
    m.detail = false
    year = left(m.dates[index], 4)
    if m.task <> invalid and m.task.year = year
        if m.data <> invalid then renderDay()
        return
    end if
    if m.task <> invalid
        m.task.unobserveField("snapshot")
        m.task.control = "stop"
    end if
    m.page.visible = false
    m.illustration.visible = false
    m.data = invalid
    m.labels.heading.text = "Oremus…"
    m.task = CreateObject("roSGNode", "ContentTask")
    m.task.year = year
    m.task.observeField("snapshot", "loaded")
    m.task.control = "run"
end sub

sub loaded(event as object)
    if not event.getRoSGNode().isSameNode(m.task) then return
    m.data = event.getData()
    renderDay()
end sub

sub renderDay()
    day = m.data.days[m.dates[m.index]]
    m.day = day
    m.labels.date.text = day.longDate
    season = day.seasonName
    if season = invalid then season = m.config.seasons[day.season]
    if season = invalid then season = day.season
    m.labels.season.text = season
    m.labels.feast.text = day.name
    m.labels.rank.text = rankFor(day, m.config)
    m.top.findNode("ribbon").visible = true
    m.top.findNode("ribbon").color = m.config.swatches[day.color]
    m.labels.comms.text = ""
    if day.comms <> "" then m.labels.comms.text = "Commemoration: " + day.comms
    m.art = invalid
    if day.picture <> invalid then m.art = m.data.pictures[day.picture]
    m.frame.visible = m.art <> invalid
    m.labels.artTitle.text = ""
    m.labels.artist.text = ""
    if m.art <> invalid
        showPainting(m.art)
        m.labels.artTitle.text = m.art.title
        m.labels.artist.text = m.art.by
    else
        m.detail = false
    end if
    m.story = storyFor(day, m.data.stories)
    m.illustration.visible = true
    m.page.visible = true
    showControls()
end sub

sub showPainting(art as object)
    if m.paintingFile = art.file then return
    m.paintingFile = art.file
    scale = 402 / art.h
    if scale * art.w > 438 then scale = 438 / art.w
    wide = int(scale * art.w)
    high = int(scale * art.h)
    m.frame.translation = [284 - int(wide / 2), 316 - int(high / 2)]
    margins = { outer: 28, inset: 24, inner: 18, mount: 16, painting: 0 }
    for each id in margins
        node = m.top.findNode(id)
        node.width = wide + margins[id]
        node.height = high + margins[id]
    end for
    thumbnail = "pkg:/media/" + art.file
    m.painting.loadingBitmapUri = thumbnail
    m.painting.failedBitmapUri = thumbnail
    m.painting.loadingBitmapOpacity = 1
    m.painting.failedBitmapOpacity = 1
    if m.config.base <> ""
        m.painting.uri = m.config.base + "/media/" + art.file
    else
        m.painting.uri = thumbnail
    end if
end sub

