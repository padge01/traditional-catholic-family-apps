sub init()
    raw = ReadAsciiFile("pkg:/data/catalog.json")
    m.cat = ParseJson(raw)
    if m.cat = invalid then m.cat = { books: [], listen: [], gallery: [] }
    m.mediaBase = m.cat.mediaBase
    if m.mediaBase = invalid then m.mediaBase = "https://padge01.github.io/traditional-catholic-family-apps/storybook/media"

    m.activeTab = 0       ' 0=Books, 1=Listen
    m.zone = "grid"       ' "tabs", "cols", "grid", "listen", "reader"
    m.colKeys = ["all", "saints", "leslie-brooke", "beatrix-potter", "classics"]
    m.colIdx = 0
    m.filteredBooks = []

    ' Reader state
    m.openBook = invalid
    m.pageIdx = 0
    m.audioMode = "none"  ' "none", "book", "listen"
    m.audioPlaying = false

    ' Listen state
    m.listenIdx = 0
    m.listenChIdx = 0
    m.galleryIdx = 0
    m.tickCount = 0

    m.shelfView = m.top.findNode("shelfView")
    m.listenView = m.top.findNode("listenView")
    m.readerView = m.top.findNode("readerView")
    m.bookGrid = m.top.findNode("bookGrid")
    m.listenList = m.top.findNode("listenList")
    m.hintLabel = m.top.findNode("hintLabel")
    m.audioLabel = m.top.findNode("audioLabel")

    m.audioPlayer = m.top.findNode("audioPlayer")
    m.audioPlayer.observeField("state", "onAudioState")
    m.syncTimer = m.top.findNode("syncTimer")
    m.syncTimer.observeField("fire", "onSyncTick")

    m.bookGrid.observeField("itemFocused", "onBookFocused")
    m.bookGrid.observeField("itemSelected", "onBookSelected")
    m.listenList.observeField("itemFocused", "onListenFocused")
    m.listenList.observeField("itemSelected", "onListenSelected")

    populateCollections()
    populateListen()
    renderChrome()
    m.bookGrid.setFocus(true)
end sub

function mediaUrl(rel as dynamic) as string
    if rel = invalid or rel = "" then return ""
    return m.mediaBase + "/" + rel
end function

sub populateCollections()
    want = m.colKeys[m.colIdx]
    m.filteredBooks = []
    if m.cat.books <> invalid
        for each b in m.cat.books
            if want = "all" or b.collection = want
                m.filteredBooks.Push(b)
            end if
        end for
    end if

    root = CreateObject("roSGNode", "ContentNode")
    for each b in m.filteredBooks
        item = root.CreateChild("ContentNode")
        item.HDPosterUrl = mediaUrl(b.thumb)
        item.SDPosterUrl = mediaUrl(b.thumb)
        item.ShortDescriptionLine1 = sbClean(b.title)
        item.ShortDescriptionLine2 = sbClean(b.author) + " · " + sbMinutesLabel(b.duration)
    end for
    m.bookGrid.content = root
    updateShelfMeta(0)
end sub

sub updateShelfMeta(idx as integer)
    if idx < 0 or idx >= m.filteredBooks.Count()
        m.top.findNode("shelfSelectedTitle").text = ""
        m.top.findNode("shelfSelectedMeta").text = ""
        return
    end if
    b = m.filteredBooks[idx]
    m.top.findNode("shelfSelectedTitle").text = sbClean(b.title) + "  -  " + sbClean(b.author)
    m.top.findNode("shelfSelectedMeta").text = b.pages.Count().ToStr() + " pages   |   " + sbMinutesLabel(b.duration)
end sub

sub onBookFocused()
    updateShelfMeta(m.bookGrid.itemFocused)
end sub

sub onBookSelected()
    idx = m.bookGrid.itemSelected
    if idx >= 0 and idx < m.filteredBooks.Count()
        openBookReader(m.filteredBooks[idx])
    end if
end sub

sub renderChrome()
    for i = 0 to 1
        bg = m.top.findNode("tab" + i.ToStr() + "Bg")
        lbl = m.top.findNode("tab" + i.ToStr() + "Lbl")
        if i = m.activeTab
            if m.zone = "tabs" then bg.color = "0xF0C96BFF" else bg.color = "0xD4A94BFF"
            lbl.color = "0x1C1814FF"
        else
            bg.color = "0x2C251FFF"
            lbl.color = "0xF3ECE0FF"
        end if
    end for

    for c = 0 to 4
        cbg = m.top.findNode("col" + c.ToStr() + "Bg")
        clbl = m.top.findNode("col" + c.ToStr() + "Lbl")
        if c = m.colIdx
            if m.zone = "cols" then cbg.color = "0xF0C96BFF" else cbg.color = "0xD4A94BFF"
            clbl.color = "0x1C1814FF"
        else
            cbg.color = "0x2C251FFF"
            clbl.color = "0xF3ECE0FF"
        end if
    end for

    m.shelfView.visible = (m.zone <> "reader" and m.activeTab = 0)
    m.listenView.visible = (m.zone <> "reader" and m.activeTab = 1)
    m.readerView.visible = (m.zone = "reader")

    if m.zone = "reader"
        m.hintLabel.text = "LEFT/RIGHT: Turn Page   |   OK or PLAY: Read to Me / Pause   |   BACK: Bookshelf"
    else if m.zone = "tabs"
        m.hintLabel.text = "LEFT/RIGHT: Books / Listen   |   DOWN or OK: Enter"
    else if m.zone = "cols"
        m.hintLabel.text = "LEFT/RIGHT: Choose Collection   |   DOWN or OK: Browse Books   |   UP: Top Bar"
    else if m.activeTab = 0
        m.hintLabel.text = "ARROWS: Choose Book   |   OK: Open Book   |   UP at top row: Collections"
    else
        m.hintLabel.text = "UP/DOWN: Choose Audiobook or Music   |   OK: Play/Pause   |   LEFT/RIGHT: Chapter   |   BACK: Top Bar"
    end if
end sub

' =============================================================================
' READ-ALOUD BOOK READER
' =============================================================================

sub openBookReader(b as object)
    stopAudio()
    m.openBook = b
    m.pageIdx = 0
    m.zone = "reader"
    m.top.setFocus(true)
    renderChrome()
    renderReaderPage()
end sub

sub renderReaderPage()
    if m.openBook = invalid then return
    pages = m.openBook.pages
    total = pages.Count()
    if m.pageIdx < 0 then m.pageIdx = 0
    if m.pageIdx >= total then m.pageIdx = total - 1
    pg = pages[m.pageIdx]

    m.top.findNode("readerBookTitle").text = sbClean(m.openBook.title) + "  -  " + sbClean(m.openBook.author)
    if m.pageIdx = 0
        m.top.findNode("readerPageCount").text = "Title Page   (" + (total - 1).ToStr() + " pages)"
    else
        m.top.findNode("readerPageCount").text = "Page " + m.pageIdx.ToStr() + " of " + (total - 1).ToStr()
    end if

    m.top.findNode("readerImg").uri = mediaUrl(m.openBook.slug + "/" + pg.img)
    heading = ""
    if pg.heading <> invalid then heading = sbClean(pg.heading)
    if m.pageIdx = 0 and heading = "" then heading = sbClean(m.openBook.title)
    m.top.findNode("readerHeading").text = heading
    m.top.findNode("readerText").text = sbClean(pg.text)

    if m.audioMode = "book" and m.audioPlaying
        m.top.findNode("readerStatus").text = "Reading aloud...  (Press OK to pause)"
    else
        m.top.findNode("readerStatus").text = "Press OK to Read to Me, or LEFT/RIGHT to turn pages"
    end if

    frac = (m.pageIdx + 1) / total
    m.top.findNode("readerProgress").width = Int(1920 * frac)
end sub

sub toggleBookAudio()
    if m.openBook = invalid then return
    if m.audioMode = "book" and m.audioPlaying
        m.audioPlayer.control = "pause"
        m.audioPlaying = false
        m.syncTimer.control = "stop"
        m.audioLabel.text = "Paused"
        renderReaderPage()
    else if m.audioMode = "book" and not m.audioPlaying
        m.audioPlayer.control = "resume"
        m.audioPlaying = true
        m.syncTimer.control = "start"
        m.audioLabel.text = "Reading aloud"
        renderReaderPage()
    else
        pg = m.openBook.pages[m.pageIdx]
        startSec = 0.0
        if pg.start <> invalid and pg.start > 0 then startSec = pg.start
        playStream(mediaUrl(m.openBook.slug + "/" + m.openBook.audio), m.openBook.title, "book", startSec)
        renderReaderPage()
    end if
end sub

sub turnReaderPage(delta as integer)
    if m.openBook = invalid then return
    nextIdx = m.pageIdx + delta
    if nextIdx < 0 or nextIdx >= m.openBook.pages.Count() then return
    m.pageIdx = nextIdx
    renderReaderPage()
    if m.audioMode = "book" and m.audioPlaying
        tStart = m.openBook.pages[m.pageIdx].start
        if tStart <> invalid and tStart >= 0 then m.audioPlayer.seek = tStart
    end if
end sub

' =============================================================================
' LISTEN & REST (8 AUDIOBOOKS + 6 CLASSICAL MUSIC)
' =============================================================================

sub populateListen()
    root = CreateObject("roSGNode", "ContentNode")
    if m.cat.listen <> invalid
        for each item in m.cat.listen
            node = root.CreateChild("ContentNode")
            node.title = sbClean(item.title)
        end for
    end if
    m.listenList.content = root
    renderListenDetail()
end sub

sub onListenFocused()
    m.listenIdx = m.listenList.itemFocused
    if m.audioMode <> "listen" then m.listenChIdx = 0
    renderListenDetail()
end sub

sub onListenSelected()
    if m.cat.listen = invalid or m.listenIdx >= m.cat.listen.Count() then return
    item = m.cat.listen[m.listenIdx]
    if m.audioMode = "listen" and m.audioPlaying
        m.audioPlayer.control = "pause"
        m.audioPlaying = false
        m.syncTimer.control = "stop"
        m.audioLabel.text = "Paused"
        renderListenDetail()
    else
        playListenChapter(item, m.listenChIdx)
    end if
end sub

sub playListenChapter(item as object, chIdx as integer)
    if item.chapters = invalid or item.chapters.Count() = 0 then return
    if chIdx < 0 then chIdx = 0
    if chIdx >= item.chapters.Count() then chIdx = item.chapters.Count() - 1
    m.listenChIdx = chIdx
    ch = item.chapters[chIdx]
    playStream(mediaUrl(ch.file), item.title, "listen", 0.0)
    renderListenDetail()
end sub

sub renderListenDetail()
    if m.cat.listen = invalid or m.listenIdx < 0 or m.listenIdx >= m.cat.listen.Count() then return
    item = m.cat.listen[m.listenIdx]
    m.top.findNode("listenTitle").text = sbClean(item.title)
    m.top.findNode("listenSub").text = sbClean(item.subtitle)

    artRel = item.cover
    if item.chapters <> invalid and m.listenChIdx < item.chapters.Count()
        ch = item.chapters[m.listenChIdx]
        if ch.cover <> invalid and ch.cover <> "" then artRel = ch.cover
        if item.chapters.Count() > 1
            m.top.findNode("listenChapterLbl").text = "Chapter " + (m.listenChIdx + 1).ToStr() + " of " + item.chapters.Count().ToStr() + "  -  " + sbClean(ch.title)
        else
            m.top.findNode("listenChapterLbl").text = sbMinutesLabel(ch.duration)
        end if
    end if
    if artRel <> invalid and artRel <> "" then m.top.findNode("listenArt").uri = mediaUrl(artRel)
    if m.audioMode = "listen" and m.audioPlaying
        m.top.findNode("listenTimeLbl").text = "Playing...  (Press OK to pause, LEFT/RIGHT for chapters)"
    else
        m.top.findNode("listenTimeLbl").text = "Press OK to listen"
    end if
end sub

' =============================================================================
' SHARED AUDIO & SYNC TIMER
' =============================================================================

sub playStream(streamUrl as string, title as string, mode as string, startSec as float)
    node = CreateObject("roSGNode", "ContentNode")
    node.url = streamUrl
    node.title = title
    node.streamFormat = "mp4"
    if startSec > 0 then node.playStart = startSec

    m.audioMode = mode
    m.audioPlaying = true
    m.audioPlayer.content = node
    m.audioPlayer.loop = false
    m.audioPlayer.control = "play"
    m.syncTimer.control = "start"
    m.audioLabel.text = "Playing: " + sbClean(title)
end sub

sub stopAudio()
    m.audioPlayer.control = "stop"
    m.syncTimer.control = "stop"
    m.audioPlaying = false
    m.audioMode = "none"
    m.audioLabel.text = ""
end sub

sub onAudioState()
    st = m.audioPlayer.state
    if st = "finished"
        if m.audioMode = "listen" and m.cat.listen <> invalid and m.listenIdx < m.cat.listen.Count()
            item = m.cat.listen[m.listenIdx]
            if m.listenChIdx + 1 < item.chapters.Count()
                playListenChapter(item, m.listenChIdx + 1)
                return
            end if
        end if
        stopAudio()
        if m.zone = "reader" then renderReaderPage()
        if m.activeTab = 1 then renderListenDetail()
    else if st = "error"
        stopAudio()
        m.audioLabel.text = "Audio needs Wi-Fi"
    end if
end sub

sub onSyncTick()
    if not m.audioPlaying then return
    playSec = m.audioPlayer.position
    if playSec = invalid or playSec < 0 then return
    m.tickCount = m.tickCount + 1

    if m.audioMode = "book" and m.openBook <> invalid
        m.audioLabel.text = "Reading  " + sbFormatTime(Int(playSec))
        matched = 0
        for i = 0 to m.openBook.pages.Count() - 1
            st = m.openBook.pages[i].start
            if st <> invalid and st <= playSec then matched = i
        end for
        if matched <> m.pageIdx
            m.pageIdx = matched
            renderReaderPage()
        end if
    else if m.audioMode = "listen"
        m.audioLabel.text = "Playing  " + sbFormatTime(Int(playSec))
        m.top.findNode("listenTimeLbl").text = "Elapsed: " + sbFormatTime(Int(playSec))
        ' Rotate calm gallery painting every 30 seconds on music tracks
        if (m.tickCount mod 60) = 0 and m.cat.gallery <> invalid and m.cat.gallery.Count() > 0
            item = m.cat.listen[m.listenIdx]
            if item <> invalid and item.kind = "music"
                m.galleryIdx = (m.galleryIdx + 1) mod m.cat.gallery.Count()
                m.top.findNode("listenArt").uri = mediaUrl(m.cat.gallery[m.galleryIdx].file)
            end if
        end if
    end if
end sub

' =============================================================================
' REMOTE NAVIGATION
' =============================================================================

function onKeyEvent(key as string, press as boolean) as boolean
    if not press then return false

    if m.zone = "reader"
        if key = "back"
            stopAudio()
            m.openBook = invalid
            m.zone = "grid"
            renderChrome()
            m.bookGrid.setFocus(true)
            return true
        else if key = "left" or key = "rewind"
            turnReaderPage(-1)
            return true
        else if key = "right" or key = "fastforward"
            turnReaderPage(1)
            return true
        else if key = "OK" or key = "play"
            toggleBookAudio()
            return true
        end if
        return false
    end if

    if m.zone = "tabs"
        if key = "left" and m.activeTab > 0
            m.activeTab = 0
            renderChrome()
            return true
        else if key = "right" and m.activeTab < 1
            m.activeTab = 1
            renderChrome()
            return true
        else if key = "down" or key = "OK"
            if m.activeTab = 0
                m.zone = "cols"
                m.top.setFocus(true)
            else
                m.zone = "listen"
                m.listenList.setFocus(true)
            end if
            renderChrome()
            return true
        end if
        return false
    end if

    if m.zone = "cols"
        if key = "up"
            m.zone = "tabs"
            renderChrome()
            return true
        else if key = "left" and m.colIdx > 0
            m.colIdx = m.colIdx - 1
            populateCollections()
            renderChrome()
            return true
        else if key = "right" and m.colIdx < 4
            m.colIdx = m.colIdx + 1
            populateCollections()
            renderChrome()
            return true
        else if key = "down" or key = "OK"
            m.zone = "grid"
            renderChrome()
            m.bookGrid.setFocus(true)
            return true
        else if key = "back"
            m.zone = "tabs"
            renderChrome()
            return true
        end if
        return false
    end if

    if m.zone = "grid"
        if key = "up" or key = "back"
            m.zone = "cols"
            m.top.setFocus(true)
            renderChrome()
            return true
        end if
        return false
    end if

    if m.zone = "listen"
        if key = "back"
            m.zone = "tabs"
            m.top.setFocus(true)
            renderChrome()
            return true
        else if key = "left" or key = "rewind"
            if m.cat.listen <> invalid and m.listenIdx < m.cat.listen.Count()
                item = m.cat.listen[m.listenIdx]
                if m.listenChIdx > 0 then playListenChapter(item, m.listenChIdx - 1)
            end if
            return true
        else if key = "right" or key = "fastforward"
            if m.cat.listen <> invalid and m.listenIdx < m.cat.listen.Count()
                item = m.cat.listen[m.listenIdx]
                if m.listenChIdx + 1 < item.chapters.Count() then playListenChapter(item, m.listenChIdx + 1)
            end if
            return true
        else if key = "play"
            onListenSelected()
            return true
        end if
        return false
    end if

    return false
end function
