sub main()
    pointer = ParseJson(ReadAsciiFile("pkg:/pointer.json"))
    print validPointer(pointer, 2)
    print validPointer(pointer, 3)
    pointer.bytes = 2097153
    print validPointer(pointer, 2)
    body = ReadAsciiFile("pkg:/body.json")
    baseline = "0123456789abcdef"
    edition = decodeEdition(body, baseline, 3)
    print edition.version
    m.global = { oremusBooks: edition.files }
    print packaged("stories").seasons.test
    print packaged("ordinary")[0].title
    print decodeEdition(body, baseline, 4) = invalid
    print decodeEdition(body, "fedcba9876543210", 3) = invalid
    print decodeEdition(ReadAsciiFile("pkg:/bad.json"), baseline, 3) = invalid
    print validBook("content/ordinary.json", packaged("ordinary"))
    print validBook("content/ordinary.json", { title: "bad" })
    print validBook("content/stories.json", [1])
    print validBook("content/calendar/2026.json", ParseJson(ReadAsciiFile("pkg:/content/calendar/2026.json")))
end sub
