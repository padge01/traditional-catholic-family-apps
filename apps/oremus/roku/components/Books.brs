function printedLine(line as dynamic) as string
    if GetInterface(line, "ifString") <> invalid then return line
    if GetInterface(line, "ifArray") = invalid then return ""
    if line.count() = 3 then return line[1] + " " + line[2]
    return line[1]
end function

function printedText(lines as object, common as dynamic, localLines as dynamic) as string
    result = []
    for each entry in lines
        line = entry
        if common <> invalid
            if entry < common.count()
                line = common[entry]
            else
                line = localLines[entry - common.count()]
            end if
        end if
        result.push(printedLine(line))
    end for
    return result.join(chr(10)).replace("{{", "").replace("}}", "")
end function

function officeBook(month as object, common as object, iso as string, hour as string) as object
    selection = month.days[iso][hour]
    entries = []
    for each index in selection.rows
        row = month.rows[index]
        entries.push({
            title: row.title
            en: printedText(row.en, common, month.lines)
            la: printedText(row.la, common, month.lines)
        })
    end for
    return { entries: entries, caption: selection.title + " · " + selection.rank }
end function

function massBook(parts as object) as object
    entries = []
    for each part in parts
        title = part.title.trim()
        english = printedText(part.en, invalid, invalid)
        latin = printedText(part.la, invalid, invalid)
        if title = "" and entries.count() > 0
            previous = entries[entries.count() - 1]
            previous.en += chr(10) + chr(10) + english
            previous.la += chr(10) + chr(10) + latin
        else
            if title = "" then title = "Beginning"
            entries.push({ title: title, en: english, la: latin })
        end if
    end for
    return { entries: entries }
end function

function fullOrder(index as object, iso as string, form as integer, readBook as dynamic) as dynamic
    orderId = index.dates[iso]
    if orderId = invalid then return invalid
    pages = {}
    parts = []
    for each ref in index.orders[orderId].masses[form].parts
        page = index.pages[int(ref / index.pageSize)]
        if pages[page] = invalid
            dictionary = readBook("content/full-mass/" + page + ".json")
            if dictionary = invalid then return invalid
            pages[page] = dictionary
        end if
        parts.push(pages[page][ref mod index.pageSize])
    end for
    return massBook(parts)
end function

' The last entry the chosen voice has reached: each Rosary entry holds one start time per voice.
function stepAt(entries as object, position as float, voice as integer) as integer
    matched = 0
    for each entry in entries
        if entry.at = invalid then exit for
        if entry.at[voice] > position + 0.25 then exit for
        matched++
    end for
    if matched = 0 then return 0
    return matched - 1
end function

function readingText(entry as object, language as string) as string
    if entry[language] <> invalid then return entry[language]
    return "Irish unavailable. Showing English." + chr(10) + chr(10) + entry.en
end function
