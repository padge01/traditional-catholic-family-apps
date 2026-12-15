function packaged(name as string) as dynamic
    path = "content/" + name + ".json"
    if m.books = invalid then m.books = m.global.oremusBooks
    if m.books[path] <> invalid then return ParseJson(m.books[path])
    return ParseJson(ReadAsciiFile("pkg:/" + path))
end function
