sub showAudioStatus()
    status = "Offline edition"
    if m.config.base <> ""
        status = ""
        if not m.choices.visible and m.section <> "Calendar" then status = "Play: Chant"
        if m.section = "Prayers" then status = ""
    end if
    if m.section = "Rosary" and m.config.base <> ""
        voice = m.config.voices[m.voice]
        status = voice.label + " · " + voice.detail
    end if
    if m.active <> ""
        if m.audio.state = "playing" then status = "Playing: " + m.audioLabel
        if m.audio.state = "paused" then status = "Paused: " + m.audioLabel
        if m.audio.state = "buffering" then status = "Loading: " + m.audioLabel
        if m.audio.state = "error" then status = "Audio unavailable · Play to retry"
    end if
    m.labels.status.text = status
end sub

sub stopDevotion()
    if m.active <> "rosary" and m.active <> "bells" then return
    m.active = ""
    m.audio.control = "stop"
    m.seekTarget = invalid
end sub

sub toggleAudio(kind as string, label as string, file as string, offset as float)
    if m.config.base = "" then return
    if m.active = kind and m.audio.state = "playing"
        m.audio.control = "pause"
    else if m.active = kind and m.audio.state = "paused"
        m.audio.control = "resume"
    else
        m.audio.control = "stop"
        m.active = kind
        m.audioLabel = label
        m.seekTarget = invalid
        m.seekSent = false
        if offset > 0 then m.seekTarget = offset
        item = CreateObject("roSGNode", "ContentNode")
        item.url = m.config.root + "/" + file
        item.title = label
        item.streamFormat = "mp4"
        if lcase(right(file, 4)) = ".mp3" then item.streamFormat = "mp3"
        m.audio.content = item
        m.audio.control = "play"
    end if
end sub

sub playChant()
    if m.tracks.count() = 0 then return
    track = m.tracks[m.track]
    toggleAudio(track.file, track.label, track.file, 0)
end sub

sub playReader()
    current = m.book.entries[m.entry]
    if current.at <> invalid
        voice = m.config.voices[m.voice]
        toggleAudio("rosary", voice.label, voice.files[m.mysteries.id], current.at[m.voice])
    else if current.bells = true
        toggleAudio("bells", "Angelus bells", "media/sounds/angelus-bells.m4a", 0)
    else
        playChant()
    end if
end sub

sub audioChanged()
    if m.audio.state = "playing" and m.seekTarget <> invalid and m.seekSent = false
        m.seekSent = true
        m.audio.seek = m.seekTarget
    end if
    if m.audio.state = "finished" or m.audio.state = "error" then m.seekTarget = invalid
    showAudioStatus()
end sub

sub followPrayer()
    if m.active <> "rosary" or m.audio.state <> "playing" or m.menu <> "" then return
    if m.section <> "Rosary" or m.book = invalid then return
    position = m.audio.position
    if position = invalid then return
    if m.seekTarget <> invalid
        if position < m.seekTarget - 1 then return
        m.seekTarget = invalid
    end if
    index = stepAt(m.book.entries, position, m.voice)
    if index = m.entry then return
    m.entry = index
    m.family = false
    renderBook()
end sub
