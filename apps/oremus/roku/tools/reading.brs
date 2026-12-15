sub main()
    config = ParseJson(ReadAsciiFile("pkg:/channel/config.json"))
    stories = ParseJson(ReadAsciiFile("pkg:/channel/content/stories.json"))
    days = ParseJson(ReadAsciiFile("pkg:/channel/content/calendar/2026.json"))
    for each iso in ["2026-01-01", "2026-01-02", "2026-01-19", "2026-12-25"]
        print storyFor(days[iso], stories)
    end for
    print rankFor(days["2026-01-01"], config)
    print config.dates[dateIndex(config.dates, "2028-02-29") + 1]
    print config.dates[dateIndex(config.dates, "2026-12-31") + 1]
end sub
