sub init()
    ' Load bundled core.json (2026-2028 calendar, saints, rosary, prayers, stations, jesse, tracks)
    raw = ReadAsciiFile("pkg:/data/core.json")
    m.core = ParseJson(raw)
    if m.core = invalid then m.core = {}

    m.mediaBase = m.core.mediaBase
    if m.mediaBase = invalid then m.mediaBase = "https://padge01.github.io/traditional-catholic-family-apps/oremus"

    ' Navigation & screen state
    m.activeTab = 0          ' 0=Today, 1=Rosary, 2=Office, 3=Prayers, 4=Stations, 5=Jesse
    m.focusZone = "content"  ' "tabs" or "content"
    m.currentDate = oremusTodayIso()
    if m.core.days <> invalid and not m.core.days.DoesExist(m.currentDate)
        m.currentDate = "2026-11-27"
    end if

    ' Today state
    m.todayBtnIdx = 0
    m.todayTrackIdx = 0
    m.todayAntiphonLa = false

    ' Rosary state
    m.rosarySetId = "joyful"
    m.rosaryStepIdx = 0
    m.rosaryBtnIdx = 0
    m.rosaryVoice = "chant" ' "chant" or "silent"
    m.audioMode = "none"    ' "none", "chant", "rosary"
    m.audioPlaying = false
    m.audioUrl = ""

    ' Office state (defaults to Mass Readings, LA | EN side-by-side)
    m.officeView = "mass"    ' "mass" or "breviary"
    m.officeHourIdx = findHourIndex(oremusCurrentHourId())
    m.officeMassIdx = 0
    m.officeMassNames = []
    m.officeLangMode = "both" ' "both", "en", "latin"
    m.officeRows = []
    m.officePages = [{ left: "", right: "" }]
    m.officePageIdx = 0
    m.officeBtnIdx = 0
    m.officeInControls = false
    m.officeLoadedKey = ""

    ' Prayers state
    m.prayerIdx = 0
    m.prayerLang = "en" ' "en" or "la"
    m.prayerPages = [""]
    m.prayerPageIdx = 0

    ' Stations & Jesse state
    m.stationIdx = 0
    m.stationLatin = false
    m.jesseIdx = 0

    ' Bind nodes
    m.liturgicalBar = m.top.findNode("liturgicalBar")
    m.views = [
        m.top.findNode("todayView"),
        m.top.findNode("rosaryView"),
        m.top.findNode("officeView"),
        m.top.findNode("prayersView"),
        m.top.findNode("stationsView"),
        m.top.findNode("jesseView")
    ]
    m.hintLabel = m.top.findNode("hintLabel")
    m.audioStatusLabel = m.top.findNode("audioStatusLabel")

    m.audioPlayer = m.top.findNode("audioPlayer")
    m.audioPlayer.observeField("state", "onAudioStateChanged")

    m.rosaryTimer = m.top.findNode("rosaryTimer")
    m.rosaryTimer.observeField("fire", "onRosaryTick")

    m.netTask = m.top.findNode("netTask")
    m.netTask.mediaBase = m.mediaBase
    m.netTask.observeField("response", "onNetResponse")

    m.prayersList = m.top.findNode("prayersList")
    populatePrayersList()
    m.prayersList.observeField("itemFocused", "onPrayerFocused")

    ' Initialize Rosary mystery set from today's 1962 calendar
    todayObj = getDayObj(m.currentDate)
    if todayObj <> invalid and todayObj.rs <> invalid
        m.rosarySetId = todayObj.rs
    end if

    renderTabs()
    renderToday()
    renderRosary()
    renderPrayer()
    renderStation()
    renderJesse()
    updateHints()
    m.top.setFocus(true)
end sub

function findHourIndex(hourId as string) as integer
    if m.core.hours = invalid then return 6
    for i = 0 to m.core.hours.Count() - 1
        if m.core.hours[i].id = hourId then return i
    end for
    return 6
end function

function getDayObj(iso as string) as dynamic
    if m.core.days = invalid then return invalid
    if m.core.days.DoesExist(iso) then return m.core.days[iso]
    return invalid
end function

function mediaUrl(relPath as string) as string
    if relPath = invalid or relPath = "" then return ""
    return m.mediaBase + "/media/" + relPath
end function

' =============================================================================
' TABS & NAVIGATION RENDERING
' =============================================================================

sub renderTabs()
    for i = 0 to 5
        bg = m.top.findNode("tab" + i.ToStr() + "Bg")
        lbl = m.top.findNode("tab" + i.ToStr() + "Lbl")
        if i = m.activeTab
            if m.focusZone = "tabs"
                bg.color = "0xF0C96BFF"
                lbl.color = "0x1A1612FF"
            else
                bg.color = "0xD4A94BFF"
                lbl.color = "0x1A1612FF"
            end if
        else
            bg.color = "0x2B241EFF"
            lbl.color = "0xF3ECE0FF"
        end if
        m.views[i].visible = (i = m.activeTab)
    end for

    if m.activeTab = 2
        ensureOfficeLoaded()
    end if
    if m.activeTab = 3 and m.focusZone = "content"
        m.prayersList.setFocus(true)
    else
        m.top.setFocus(true)
    end if
    updateHints()
end sub

sub setBtnHighlight(prefix as string, count as integer, activeIdx as integer, active as boolean)
    for i = 0 to count - 1
        bg = m.top.findNode(prefix + i.ToStr() + "Bg")
        lbl = m.top.findNode(prefix + i.ToStr() + "Lbl")
        if bg <> invalid and lbl <> invalid
            if active and i = activeIdx
                bg.color = "0xD4A94BFF"
                lbl.color = "0x1A1612FF"
            else
                bg.color = "0x2B241EFF"
                lbl.color = "0xF3ECE0FF"
            end if
        end if
    end for
end sub

sub updateHints()
    if m.focusZone = "tabs"
        m.hintLabel.text = "LEFT/RIGHT: Switch Section   |   DOWN or OK: Enter Page"
        return
    end if
    if m.activeTab = 0
        m.hintLabel.text = "LEFT/RIGHT: Move Button   |   OK: Press   |   UP: Top Menu   |   *: Toggle Antiphon EN/LA"
    else if m.activeTab = 1
        m.hintLabel.text = "LEFT/RIGHT: Button (or REW/FF: Bead)   |   OK: Press   |   PLAY: Chant   |   *: Switch Mysteries"
    else if m.activeTab = 2
        if m.officeInControls
            m.hintLabel.text = "LEFT/RIGHT: Pick Option   |   OK: Select   |   UP: Back to Reading"
        else
            m.hintLabel.text = "LEFT/RIGHT or OK: Turn Page   |   DOWN: Options (Mass/Breviary/Hour/Lang/Day)   |   UP: Top Menu"
        end if
    else if m.activeTab = 3
        m.hintLabel.text = "UP/DOWN: Choose Prayer   |   LEFT/RIGHT: Turn Page   |   *: English / Latin   |   BACK: Top Menu"
    else if m.activeTab = 4
        m.hintLabel.text = "LEFT/RIGHT: Previous / Next Station   |   *: English / Latin Versicle   |   UP: Top Menu"
    else if m.activeTab = 5
        m.hintLabel.text = "LEFT/RIGHT: Previous / Next Advent Day   |   UP: Top Menu"
    end if
end sub

' =============================================================================
' 1. TODAY VIEW
' =============================================================================

sub renderToday()
    d = getDayObj(m.currentDate)
    if d = invalid
        m.top.findNode("todayMeta").text = oremusFormatDate(m.currentDate)
        m.top.findNode("todayFeast").text = "Outside 2026-2028 bundled calendar"
        m.top.findNode("todayBadges").text = ""
        return
    end if

    if d.c <> invalid and Len(d.c) = 7
        m.liturgicalBar.color = "0x" + Mid(d.c, 2) + "FF"
    end if

    m.top.findNode("todayArt").uri = mediaUrl(d.art)
    m.top.findNode("todayArtCredit").text = oremusCleanText(d.ac)
    m.top.findNode("todayMeta").text = UCase(d.s) + "   |   " + oremusFormatDate(m.currentDate) + "   |   " + d.cn
    m.top.findNode("todayFeast").text = oremusCleanText(d.t)

    badgeParts = []
    if d.r <> invalid and d.r <> "" then badgeParts.Push(d.r)
    if d.b <> invalid
        for each b in d.b
            badgeParts.Push(b)
        end for
    end if
    if d.cm <> invalid and d.cm.Count() > 0
        badgeParts.Push("Commemoration: " + d.cm.Join(", "))
    end if
    m.top.findNode("todayBadges").text = oremusCleanText(badgeParts.Join("   |   "))

    m.top.findNode("todaySaintTitle").text = oremusCleanText(d.sn)
    saintTxt = oremusCleanText(d.sb)
    if d.sk <> invalid and d.sk <> ""
        saintTxt = saintTxt + Chr(10) + "Look closely: " + oremusCleanText(d.sk)
    end if
    m.top.findNode("todaySaintBody").text = saintTxt

    mObj = invalid
    if m.core.marian <> invalid and m.core.marian.DoesExist(d.m)
        mObj = m.core.marian[d.m]
    end if
    if mObj <> invalid
        langTag = "English"
        antTxt = mObj.en
        if m.todayAntiphonLa
            langTag = "Latin"
            antTxt = mObj.la
        end if
        m.top.findNode("todayMarianTitle").text = "MARIAN ANTIPHON  -  " + oremusCleanText(mObj.title) + " (" + langTag + ")"
        m.top.findNode("todayMarianBody").text = oremusCleanText(antTxt)
    end if

    ' Update buttons
    if m.audioMode = "chant" and m.audioPlaying
        m.top.findNode("todayBtn0Lbl").text = "Pause Chant"
    else
        m.top.findNode("todayBtn0Lbl").text = "Play Sacred Chant"
    end if
    if m.core.tracks <> invalid and m.todayTrackIdx < m.core.tracks.Count()
        tr = m.core.tracks[m.todayTrackIdx]
        m.top.findNode("todayBtn1Lbl").text = tr.label
    end if
    if m.todayAntiphonLa
        m.top.findNode("todayBtn2Lbl").text = "Antiphon: LA"
    else
        m.top.findNode("todayBtn2Lbl").text = "Antiphon: EN"
    end if

    setBtnHighlight("todayBtn", 5, m.todayBtnIdx, m.focusZone = "content" and m.activeTab = 0)
end sub

sub pressTodayButton()
    if m.todayBtnIdx = 0
        toggleChantAudio()
    else if m.todayBtnIdx = 1
        if m.core.tracks <> invalid and m.core.tracks.Count() > 0
            m.todayTrackIdx = (m.todayTrackIdx + 1) mod m.core.tracks.Count()
            if m.audioMode = "chant" and m.audioPlaying
                startChantAudio()
            end if
        end if
    else if m.todayBtnIdx = 2
        m.todayAntiphonLa = not m.todayAntiphonLa
    else if m.todayBtnIdx = 3
        stepDate(-1)
    else if m.todayBtnIdx = 4
        stepDate(1)
    end if
    renderToday()
end sub

sub stepDate(delta as integer)
    cand = oremusShiftDate(m.currentDate, delta)
    if m.core.days <> invalid and m.core.days.DoesExist(cand)
        m.currentDate = cand
        m.officeLoadedKey = ""
        m.officeMassIdx = 0
        renderToday()
        if m.activeTab = 2 then ensureOfficeLoaded()
    end if
end sub

' =============================================================================
' 2. ROSARY VIEW
' =============================================================================

function getRosarySet() as dynamic
    if m.core.rosary = invalid then return invalid
    if m.core.rosary.DoesExist(m.rosarySetId) then return m.core.rosary[m.rosarySetId]
    return m.core.rosary["joyful"]
end function

sub renderRosary()
    rSet = getRosarySet()
    if rSet = invalid or rSet.steps = invalid or rSet.steps.Count() = 0 then return

    total = rSet.steps.Count()
    if m.rosaryStepIdx < 0 then m.rosaryStepIdx = 0
    if m.rosaryStepIdx >= total then m.rosaryStepIdx = total - 1
    rStep = rSet.steps[m.rosaryStepIdx]

    ' Pick Mystery painting (or first mystery during opening, fifth during closing)
    mIdx = rStep.mystery
    if mIdx < 0
        if rStep.stage = "closing" then mIdx = 4 else mIdx = 0
    end if
    if mIdx >= rSet.mysteries.Count() then mIdx = 0
    myst = rSet.mysteries[mIdx]

    m.top.findNode("rosaryArt").uri = mediaUrl(myst.art)
    if rStep.stage = "mystery"
        m.top.findNode("rosaryMysteryTitle").text = myst.number.ToStr() + ". " + oremusCleanText(myst.title)
        m.top.findNode("rosaryFruit").text = "Fruit: " + myst.fruit + Chr(10) + oremusCleanText(myst.verse)
    else if rStep.stage = "opening"
        m.top.findNode("rosaryMysteryTitle").text = "Opening Prayers"
        m.top.findNode("rosaryFruit").text = oremusCleanText(rSet.days)
    else
        m.top.findNode("rosaryMysteryTitle").text = "Closing Prayers"
        m.top.findNode("rosaryFruit").text = "Salve Regina & Concluding Prayer"
    end if

    m.top.findNode("rosarySetHeader").text = UCase(rSet.name)
    m.top.findNode("rosaryStepTitle").text = oremusCleanText(rStep.title)

    pct = (m.rosaryStepIdx + 1) / total
    fillW = Int(1168 * pct)
    if fillW < 20 then fillW = 20
    m.top.findNode("rosaryProgressFill").width = fillW

    counterTxt = "Step " + (m.rosaryStepIdx + 1).ToStr() + " of " + total.ToStr()
    if rStep.t >= 0 and m.rosaryVoice = "chant"
        counterTxt = counterTxt + "   |   Chant Cue " + oremusFormatTime(Int(rStep.t))
    end if
    m.top.findNode("rosaryBeadCounter").text = counterTxt

    m.top.findNode("rosaryTextEn").text = oremusCleanText(rStep.en)
    m.top.findNode("rosaryTextLa").text = oremusCleanText(rStep.la)

    if m.audioMode = "rosary" and m.audioPlaying
        m.top.findNode("rosaryBtn0Lbl").text = "Pause Chant"
    else
        m.top.findNode("rosaryBtn0Lbl").text = "Play Gregorian Chant"
    end if
    m.top.findNode("rosaryBtn3Lbl").text = "Set: " + UCase(Left(m.rosarySetId, 1)) + Mid(m.rosarySetId, 2)
    if m.rosaryVoice = "chant"
        m.top.findNode("rosaryBtn4Lbl").text = "Voice: Gregorian"
    else
        m.top.findNode("rosaryBtn4Lbl").text = "Voice: Silent"
    end if

    setBtnHighlight("rosaryBtn", 6, m.rosaryBtnIdx, m.focusZone = "content" and m.activeTab = 1)
end sub

sub stepRosaryBead(delta as integer, seekAudio as boolean)
    rSet = getRosarySet()
    if rSet = invalid then return
    nextIdx = m.rosaryStepIdx + delta
    if nextIdx < 0 then nextIdx = 0
    if nextIdx >= rSet.steps.Count() then nextIdx = rSet.steps.Count() - 1
    m.rosaryStepIdx = nextIdx
    renderRosary()
    if seekAudio and m.rosaryVoice = "chant" and m.audioMode = "rosary" and m.audioPlaying
        tSec = rSet.steps[m.rosaryStepIdx].t
        if tSec >= 0 then m.audioPlayer.seek = tSec
    end if
end sub

sub cycleRosarySet()
    if m.rosarySetId = "joyful"
        m.rosarySetId = "sorrowful"
    else if m.rosarySetId = "sorrowful"
        m.rosarySetId = "glorious"
    else
        m.rosarySetId = "joyful"
    end if
    m.rosaryStepIdx = 0
    renderRosary()
end sub

sub pressRosaryButton()
    if m.rosaryBtnIdx = 0
        m.rosaryVoice = "chant"
        toggleRosaryAudio()
    else if m.rosaryBtnIdx = 1
        stepRosaryBead(-1, true)
    else if m.rosaryBtnIdx = 2
        stepRosaryBead(1, true)
    else if m.rosaryBtnIdx = 3
        cycleRosarySet()
    else if m.rosaryBtnIdx = 4
        if m.rosaryVoice = "chant"
            m.rosaryVoice = "silent"
            if m.audioMode = "rosary" then stopAudio()
        else
            m.rosaryVoice = "chant"
        end if
    else if m.rosaryBtnIdx = 5
        m.rosaryStepIdx = 0
        if m.audioMode = "rosary" and m.audioPlaying then m.audioPlayer.seek = 0
    end if
    renderRosary()
end sub

' =============================================================================
' 3. OFFICE VIEW (1962 MISSAL & BREVIARY)
' =============================================================================

sub ensureOfficeLoaded()
    reqKey = m.officeView + ":" + m.currentDate + ":" + m.officeHourIdx.ToStr() + ":" + m.officeMassIdx.ToStr()
    if m.officeLoadedKey = reqKey then return
    m.officeLoadedKey = reqKey

    m.top.findNode("officeStatus").text = "Loading " + m.officeView + "..."
    m.top.findNode("officeStatus").visible = true
    m.top.findNode("officeColLeft").text = ""
    m.top.findNode("officeColRight").text = ""
    m.top.findNode("officeColSingle").text = ""
    renderOfficeChrome()

    m.netTask.control = "STOP"
    m.netTask.request = {
        kind: m.officeView,
        date: m.currentDate,
        hourIdx: m.officeHourIdx,
        massIdx: m.officeMassIdx
    }
    m.netTask.control = "RUN"
end sub

sub onNetResponse()
    resp = m.netTask.response
    if resp = invalid then return
    if resp.kind <> m.officeView or resp.date <> m.currentDate then return

    if not resp.ok
        m.officeRows = []
        m.officePages = [{ left: "", right: "" }]
        m.officePageIdx = 0
        m.top.findNode("officeStatus").text = resp.err
        m.top.findNode("officeStatus").visible = true
        renderOfficeChrome()
        return
    end if

    m.top.findNode("officeStatus").visible = false
    m.officeRows = resp.rows
    if resp.massNames <> invalid then m.officeMassNames = resp.massNames
    repaginateOffice()
end sub

sub repaginateOffice()
    m.officePages = oremusPaginateOffice(m.officeRows, m.officeLangMode, 18)
    m.officePageIdx = 0
    renderOfficePage()
end sub

sub renderOfficeChrome()
    d = getDayObj(m.currentDate)
    feast = ""
    if d <> invalid then feast = oremusCleanText(d.t)

    if m.officeView = "mass"
        label = "MASS READINGS"
        if m.officeMassNames.Count() > 1 and m.officeMassIdx < m.officeMassNames.Count()
            label = label + " (" + m.officeMassNames[m.officeMassIdx] + ")"
        end if
        m.top.findNode("officeHeader").text = label + "  -  " + feast + "  (" + oremusFormatDate(m.currentDate) + ")"
        m.top.findNode("officeBtn0Lbl").text = "Switch: Breviary"
        if m.officeMassNames.Count() > 1
            m.top.findNode("officeBtn1Lbl").text = "Mass " + (m.officeMassIdx + 1).ToStr() + "/" + m.officeMassNames.Count().ToStr()
        else
            m.top.findNode("officeBtn1Lbl").text = "1962 Missal"
        end if
    else
        hName = "Vespers"
        if m.core.hours <> invalid and m.officeHourIdx < m.core.hours.Count()
            hName = m.core.hours[m.officeHourIdx].name
        end if
        m.top.findNode("officeHeader").text = UCase(hName) + "  -  " + feast + "  (" + oremusFormatDate(m.currentDate) + ")"
        m.top.findNode("officeBtn0Lbl").text = "Switch: Mass"
        m.top.findNode("officeBtn1Lbl").text = "Hour: " + hName
    end if

    if m.officeLangMode = "both"
        m.top.findNode("officeBtn2Lbl").text = "Lang: LA | EN"
    else if m.officeLangMode = "en"
        m.top.findNode("officeBtn2Lbl").text = "Lang: English"
    else
        m.top.findNode("officeBtn2Lbl").text = "Lang: Latin"
    end if

    focusBar = m.top.findNode("officeFocusBar")
    if m.focusZone = "content" and m.activeTab = 2 and not m.officeInControls
        focusBar.color = "0xD4A94BFF"
    else
        focusBar.color = "0x3A3128FF"
    end if
    setBtnHighlight("officeBtn", 7, m.officeBtnIdx, m.focusZone = "content" and m.activeTab = 2 and m.officeInControls)
end sub

sub renderOfficePage()
    total = m.officePages.Count()
    if m.officePageIdx < 0 then m.officePageIdx = 0
    if m.officePageIdx >= total then m.officePageIdx = total - 1
    pg = m.officePages[m.officePageIdx]

    m.top.findNode("officePageLbl").text = "Page " + (m.officePageIdx + 1).ToStr() + " of " + total.ToStr()
    if m.officeLangMode = "both"
        m.top.findNode("officeDivider").visible = true
        m.top.findNode("officeColLeft").visible = true
        m.top.findNode("officeColRight").visible = true
        m.top.findNode("officeColSingle").visible = false
        m.top.findNode("officeColLeft").text = pg.left
        m.top.findNode("officeColRight").text = pg.right
    else
        m.top.findNode("officeDivider").visible = false
        m.top.findNode("officeColLeft").visible = false
        m.top.findNode("officeColRight").visible = false
        m.top.findNode("officeColSingle").visible = true
        m.top.findNode("officeColSingle").text = pg.left
    end if
    renderOfficeChrome()
end sub

sub pressOfficeButton()
    if m.officeBtnIdx = 0
        if m.officeView = "mass" then m.officeView = "breviary" else m.officeView = "mass"
        m.officeLoadedKey = ""
        ensureOfficeLoaded()
    else if m.officeBtnIdx = 1
        if m.officeView = "breviary"
            m.officeHourIdx = (m.officeHourIdx + 1) mod 8
            m.officeLoadedKey = ""
            ensureOfficeLoaded()
        else if m.officeMassNames.Count() > 1
            m.officeMassIdx = (m.officeMassIdx + 1) mod m.officeMassNames.Count()
            m.officeLoadedKey = ""
            ensureOfficeLoaded()
        end if
    else if m.officeBtnIdx = 2
        if m.officeLangMode = "both"
            m.officeLangMode = "en"
        else if m.officeLangMode = "en"
            m.officeLangMode = "latin"
        else
            m.officeLangMode = "both"
        end if
        repaginateOffice()
    else if m.officeBtnIdx = 3
        if m.officePageIdx > 0
            m.officePageIdx = m.officePageIdx - 1
            renderOfficePage()
        end if
    else if m.officeBtnIdx = 4
        if m.officePageIdx < m.officePages.Count() - 1
            m.officePageIdx = m.officePageIdx + 1
            renderOfficePage()
        end if
    else if m.officeBtnIdx = 5
        stepDate(-1)
    else if m.officeBtnIdx = 6
        stepDate(1)
    end if
end sub

' =============================================================================
' 4. PRAYERS & LITANIES VIEW
' =============================================================================

sub populatePrayersList()
    if m.core.prayers = invalid then return
    root = CreateObject("roSGNode", "ContentNode")
    for each p in m.core.prayers
        item = root.CreateChild("ContentNode")
        item.title = oremusCleanText(p.title)
    end for
    m.prayersList.content = root
end sub

sub onPrayerFocused()
    m.prayerIdx = m.prayersList.itemFocused
    m.prayerPageIdx = 0
    renderPrayer()
end sub

sub renderPrayer()
    if m.core.prayers = invalid or m.core.prayers.Count() = 0 then return
    if m.prayerIdx < 0 or m.prayerIdx >= m.core.prayers.Count() then m.prayerIdx = 0
    p = m.core.prayers[m.prayerIdx]

    bodyTxt = p.en
    langLbl = "English"
    if m.prayerLang = "la"
        bodyTxt = p.la
        langLbl = "Latin"
    end if
    m.prayerPages = oremusPaginateText(bodyTxt, 58, 14)
    if m.prayerPageIdx >= m.prayerPages.Count() then m.prayerPageIdx = m.prayerPages.Count() - 1
    if m.prayerPageIdx < 0 then m.prayerPageIdx = 0

    m.top.findNode("prayerTitle").text = oremusCleanText(p.title)
    m.top.findNode("prayerWhen").text = oremusCleanText(p.when)
    m.top.findNode("prayerMeta").text = langLbl + "   |   Page " + (m.prayerPageIdx + 1).ToStr() + "/" + m.prayerPages.Count().ToStr()
    m.top.findNode("prayerBody").text = m.prayerPages[m.prayerPageIdx]
end sub

' =============================================================================
' 5. STATIONS OF THE CROSS VIEW
' =============================================================================

sub renderStation()
    if m.core.stations = invalid or m.core.stations.items = invalid then return
    items = m.core.stations.items
    if items.Count() = 0 then return
    if m.stationIdx < 0 then m.stationIdx = 0
    if m.stationIdx >= items.Count() then m.stationIdx = items.Count() - 1
    st = items[m.stationIdx]
    v = m.core.stations.versicle

    m.top.findNode("stationArt").uri = mediaUrl(st.art)
    m.top.findNode("stationCredit").text = oremusCleanText(st.artCredit)
    m.top.findNode("stationNum").text = "STATION " + st.roman + " OF XIV"
    m.top.findNode("stationTitle").text = oremusCleanText(st.title)

    if m.stationLatin
        m.top.findNode("stationVersicle").text = oremusCleanText(v.laV + Chr(10) + v.laR)
    else
        m.top.findNode("stationVersicle").text = oremusCleanText(v.enV + Chr(10) + v.enR)
    end if
    m.top.findNode("stationScripture").text = Chr(34) + oremusCleanText(st.scripture) + Chr(34) + "  -  " + st.reference
    m.top.findNode("stationMeditation").text = oremusCleanText(st.meditation)
    m.top.findNode("stationPrayer").text = "Prayer: " + oremusCleanText(st.prayer)
end sub

' =============================================================================
' 6. JESSE TREE VIEW
' =============================================================================

sub renderJesse()
    if m.core.jesse = invalid or m.core.jesse.Count() = 0 then return
    if m.jesseIdx < 0 then m.jesseIdx = 0
    if m.jesseIdx >= m.core.jesse.Count() then m.jesseIdx = m.core.jesse.Count() - 1
    jt = m.core.jesse[m.jesseIdx]

    m.top.findNode("jesseArt").uri = mediaUrl(jt.art)
    m.top.findNode("jesseCredit").text = oremusCleanText(jt.artCredit)
    m.top.findNode("jesseBadge").text = UCase(oremusCleanText(jt.badge)) + "   (" + (m.jesseIdx + 1).ToStr() + " of " + m.core.jesse.Count().ToStr() + ")"
    m.top.findNode("jesseTitle").text = oremusCleanText(jt.title)
    m.top.findNode("jesseSymbol").text = "Ornament Symbol: " + oremusCleanText(jt.symbol)
    m.top.findNode("jesseScripture").text = Chr(34) + oremusCleanText(jt.scripture) + Chr(34) + "  -  " + jt.reference
    m.top.findNode("jesseStory").text = oremusCleanText(jt.story)
    m.top.findNode("jessePrayer").text = "Prayer: " + oremusCleanText(jt.prayer)
end sub

' =============================================================================
' AUDIO PLAYBACK (SACRED CHANTS + GREGORIAN CHANT ROSARY)
' =============================================================================

sub playAudioUrl(url as string, title as string, mode as string, startSec as float)
    node = CreateObject("roSGNode", "ContentNode")
    node.url = url
    node.title = title
    node.streamFormat = "mp4"
    if startSec > 0 then node.playStart = startSec

    m.audioMode = mode
    m.audioUrl = url
    m.audioPlaying = true
    m.audioPlayer.content = node
    m.audioPlayer.loop = (mode = "chant")
    m.audioPlayer.control = "play"

    if mode = "rosary"
        m.rosaryTimer.control = "start"
    else
        m.rosaryTimer.control = "stop"
    end if
    m.audioStatusLabel.text = "Playing: " + title
end sub

sub stopAudio()
    m.audioPlayer.control = "stop"
    m.rosaryTimer.control = "stop"
    m.audioPlaying = false
    m.audioMode = "none"
    m.audioUrl = ""
    m.audioStatusLabel.text = ""
end sub

sub startChantAudio()
    if m.core.tracks = invalid or m.todayTrackIdx >= m.core.tracks.Count() then return
    tr = m.core.tracks[m.todayTrackIdx]
    playAudioUrl(mediaUrl(tr.file), tr.label, "chant", 0)
end sub

sub toggleChantAudio()
    if m.audioMode = "chant" and m.audioPlaying
        m.audioPlayer.control = "pause"
        m.audioPlaying = false
        m.audioStatusLabel.text = "Paused"
    else if m.audioMode = "chant" and not m.audioPlaying and m.audioUrl <> ""
        m.audioPlayer.control = "resume"
        m.audioPlaying = true
        m.audioStatusLabel.text = "Playing Chant"
    else
        startChantAudio()
    end if
end sub

sub toggleRosaryAudio()
    rSet = getRosarySet()
    if rSet = invalid then return
    if m.audioMode = "rosary" and m.audioPlaying
        m.audioPlayer.control = "pause"
        m.audioPlaying = false
        m.rosaryTimer.control = "stop"
        m.audioStatusLabel.text = "Rosary Paused"
    else if m.audioMode = "rosary" and not m.audioPlaying and m.audioUrl <> ""
        m.audioPlayer.control = "resume"
        m.audioPlaying = true
        m.rosaryTimer.control = "start"
        m.audioStatusLabel.text = "Playing: Gregorian Chant Rosary"
    else
        startSec = 0.0
        if m.rosaryStepIdx < rSet.steps.Count() and rSet.steps[m.rosaryStepIdx].t > 0
            startSec = rSet.steps[m.rosaryStepIdx].t
        end if
        playAudioUrl(mediaUrl(rSet.audio), "Gregorian Chant Rosary", "rosary", startSec)
    end if
end sub

sub onAudioStateChanged()
    st = m.audioPlayer.state
    if st = "finished" or st = "error"
        m.audioPlaying = false
        m.rosaryTimer.control = "stop"
        if st = "error"
            m.audioStatusLabel.text = "Audio needs Wi-Fi"
        else
            m.audioStatusLabel.text = ""
        end if
        renderToday()
        renderRosary()
    end if
end sub

sub onRosaryTick()
    if m.audioMode <> "rosary" or not m.audioPlaying then return
    playSec = m.audioPlayer.position
    if playSec = invalid or playSec < 0 then return
    m.audioStatusLabel.text = "Gregorian Chant  " + oremusFormatTime(Int(playSec))

    rSet = getRosarySet()
    if rSet = invalid then return
    ' Advance active bead automatically to match chant playback time
    matched = -1
    for i = 0 to rSet.steps.Count() - 1
        tCue = rSet.steps[i].t
        if tCue >= 0 and tCue <= playSec then matched = i
    end for
    if matched >= 0 and matched <> m.rosaryStepIdx
        m.rosaryStepIdx = matched
        renderRosary()
    end if
end sub

' =============================================================================
' REMOTE KEY HANDLING
' =============================================================================

function onKeyEvent(key as string, press as boolean) as boolean
    if not press then return false

    ' Global Play/Pause button works on Today & Rosary
    if key = "play"
        if m.activeTab = 1
            toggleRosaryAudio()
            renderRosary()
            return true
        else
            toggleChantAudio()
            renderToday()
            return true
        end if
    end if

    ' Top tab navigation
    if m.focusZone = "tabs"
        if key = "left"
            if m.activeTab > 0
                m.activeTab = m.activeTab - 1
                renderTabs()
            end if
            return true
        else if key = "right"
            if m.activeTab < 5
                m.activeTab = m.activeTab + 1
                renderTabs()
            end if
            return true
        else if key = "down" or key = "OK"
            m.focusZone = "content"
            renderTabs()
            renderToday()
            renderRosary()
            renderOfficeChrome()
            return true
        end if
        return false
    end if

    ' BACK always returns cleanly to Top Tabs from content
    if key = "back"
        m.focusZone = "tabs"
        m.officeInControls = false
        renderTabs()
        renderToday()
        renderRosary()
        renderOfficeChrome()
        return true
    end if

    ' Per-screen content handling
    if m.activeTab = 0
        return handleTodayKey(key)
    else if m.activeTab = 1
        return handleRosaryKey(key)
    else if m.activeTab = 2
        return handleOfficeKey(key)
    else if m.activeTab = 3
        return handlePrayersKey(key)
    else if m.activeTab = 4
        return handleStationsKey(key)
    else if m.activeTab = 5
        return handleJesseKey(key)
    end if

    return false
end function

function handleTodayKey(key as string) as boolean
    if key = "up"
        m.focusZone = "tabs"
        renderTabs()
        renderToday()
        return true
    else if key = "left"
        if m.todayBtnIdx > 0 then m.todayBtnIdx = m.todayBtnIdx - 1
        renderToday()
        return true
    else if key = "right"
        if m.todayBtnIdx < 4 then m.todayBtnIdx = m.todayBtnIdx + 1
        renderToday()
        return true
    else if key = "OK"
        pressTodayButton()
        return true
    else if key = "options"
        m.todayAntiphonLa = not m.todayAntiphonLa
        renderToday()
        return true
    else if key = "rewind"
        stepDate(-1)
        return true
    else if key = "fastforward"
        stepDate(1)
        return true
    end if
    return false
end function

function handleRosaryKey(key as string) as boolean
    if key = "up"
        m.focusZone = "tabs"
        renderTabs()
        renderRosary()
        return true
    else if key = "left"
        if m.rosaryBtnIdx > 0 then m.rosaryBtnIdx = m.rosaryBtnIdx - 1
        renderRosary()
        return true
    else if key = "right"
        if m.rosaryBtnIdx < 5 then m.rosaryBtnIdx = m.rosaryBtnIdx + 1
        renderRosary()
        return true
    else if key = "OK"
        pressRosaryButton()
        return true
    else if key = "rewind"
        stepRosaryBead(-1, true)
        return true
    else if key = "fastforward"
        stepRosaryBead(1, true)
        return true
    else if key = "options"
        cycleRosarySet()
        return true
    end if
    return false
end function

function handleOfficeKey(key as string) as boolean
    if not m.officeInControls
        if key = "up"
            m.focusZone = "tabs"
            renderTabs()
            renderOfficeChrome()
            return true
        else if key = "down"
            m.officeInControls = true
            renderOfficeChrome()
            updateHints()
            return true
        else if key = "left"
            if m.officePageIdx > 0
                m.officePageIdx = m.officePageIdx - 1
                renderOfficePage()
            end if
            return true
        else if key = "right" or key = "OK"
            if m.officePageIdx < m.officePages.Count() - 1
                m.officePageIdx = m.officePageIdx + 1
                renderOfficePage()
            end if
            return true
        else if key = "options"
            if m.officeLangMode = "both"
                m.officeLangMode = "en"
            else if m.officeLangMode = "en"
                m.officeLangMode = "latin"
            else
                m.officeLangMode = "both"
            end if
            repaginateOffice()
            return true
        else if key = "rewind"
            stepDate(-1)
            return true
        else if key = "fastforward"
            stepDate(1)
            return true
        end if
        return false
    else
        if key = "up"
            m.officeInControls = false
            renderOfficeChrome()
            updateHints()
            return true
        else if key = "left"
            if m.officeBtnIdx > 0 then m.officeBtnIdx = m.officeBtnIdx - 1
            renderOfficeChrome()
            return true
        else if key = "right"
            if m.officeBtnIdx < 6 then m.officeBtnIdx = m.officeBtnIdx + 1
            renderOfficeChrome()
            return true
        else if key = "OK"
            pressOfficeButton()
            return true
        end if
        return false
    end if
end function

function handlePrayersKey(key as string) as boolean
    if key = "left"
        if m.prayerPageIdx > 0
            m.prayerPageIdx = m.prayerPageIdx - 1
            renderPrayer()
        end if
        return true
    else if key = "right"
        if m.prayerPageIdx < m.prayerPages.Count() - 1
            m.prayerPageIdx = m.prayerPageIdx + 1
            renderPrayer()
        end if
        return true
    else if key = "options" or key = "OK"
        if m.prayerLang = "en" then m.prayerLang = "la" else m.prayerLang = "en"
        m.prayerPageIdx = 0
        renderPrayer()
        return true
    end if
    return false
end function

function handleStationsKey(key as string) as boolean
    if key = "up"
        m.focusZone = "tabs"
        renderTabs()
        return true
    else if key = "left"
        if m.stationIdx > 0
            m.stationIdx = m.stationIdx - 1
            renderStation()
        end if
        return true
    else if key = "right" or key = "OK"
        if m.core.stations <> invalid and m.stationIdx < m.core.stations.items.Count() - 1
            m.stationIdx = m.stationIdx + 1
            renderStation()
        end if
        return true
    else if key = "options"
        m.stationLatin = not m.stationLatin
        renderStation()
        return true
    end if
    return false
end function

function handleJesseKey(key as string) as boolean
    if key = "up"
        m.focusZone = "tabs"
        renderTabs()
        return true
    else if key = "left"
        if m.jesseIdx > 0
            m.jesseIdx = m.jesseIdx - 1
            renderJesse()
        end if
        return true
    else if key = "right" or key = "OK"
        if m.core.jesse <> invalid and m.jesseIdx < m.core.jesse.Count() - 1
            m.jesseIdx = m.jesseIdx + 1
            renderJesse()
        end if
        return true
    end if
    return false
end function
