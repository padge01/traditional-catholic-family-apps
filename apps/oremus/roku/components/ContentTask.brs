sub init()
    m.top.functionName = "loadContent"
end sub

sub loadContent()
    days = packaged("calendar/" + m.top.year)
    pictures = packaged("pictures")
    stories = packaged("stories")
    m.top.snapshot = { days: days, pictures: pictures, stories: stories }
end sub
