' Pure utility functions for Oremus Roku channel (dates, text pagination, Office row layout).

function oremusPad2(n as integer) as string
    if n < 10 then return "0" + n.ToStr()
    return n.ToStr()
end function

function oremusTodayIso() as string
    dt = CreateObject("roDateTime")
    dt.ToLocalTime()
    return dt.GetYear().ToStr() + "-" + oremusPad2(dt.GetMonth()) + "-" + oremusPad2(dt.GetDayOfMonth())
end function

function oremusCurrentHourId() as string
    dt = CreateObject("roDateTime")
    dt.ToLocalTime()
    h = dt.GetHours()
    if h < 5 then return "matins"
    if h < 8 then return "lauds"
    if h < 9 then return "prime"
    if h < 11 then return "terce"
    if h < 14 then return "sext"
    if h < 17 then return "none"
    if h < 20 then return "vespers"
    return "compline"
end function

function oremusDaysInMonth(y as integer, m as integer) as integer
    if m = 2
        if (y mod 4 = 0 and y mod 100 <> 0) or (y mod 400 = 0) then return 29
        return 28
    end if
    if m = 4 or m = 6 or m = 9 or m = 11 then return 30
    return 31
end function

function oremusShiftDate(iso as string, delta as integer) as string
    parts = iso.Split("-")
    if parts.Count() <> 3 then return iso
    y = parts[0].ToInt()
    mo = parts[1].ToInt()
    d = parts[2].ToInt() + delta
    while d < 1
        mo = mo - 1
        if mo < 1
            mo = 12
            y = y - 1
        end if
        d = d + oremusDaysInMonth(y, mo)
    end while
    while d > oremusDaysInMonth(y, mo)
        d = d - oremusDaysInMonth(y, mo)
        mo = mo + 1
        if mo > 12
            mo = 1
            y = y + 1
        end if
    end while
    return y.ToStr() + "-" + oremusPad2(mo) + "-" + oremusPad2(d)
end function

function oremusFormatDate(iso as string) as string
    parts = iso.Split("-")
    if parts.Count() <> 3 then return iso
    months = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
    mo = parts[1].ToInt()
    d = parts[2].ToInt()
    if mo < 1 or mo > 12 then return iso
    return months[mo] + " " + d.ToStr() + ", " + parts[0]
end function

function oremusFormatTime(sec as integer) as string
    if sec < 0 then sec = 0
    mins = Int(sec / 60)
    remSec = sec mod 60
    return mins.ToStr() + ":" + oremusPad2(remSec)
end function

' Replace characters that some Roku system fonts lack (versicle/response glyphs, curly markers).
function oremusCleanText(s as string) as string
    if s = invalid then return ""
    out = s.Replace("℣", "V").Replace("℟", "R").Replace("✠", "+").Replace("✙", "+").Replace("‡", "+").Replace("†", "+")
    out = out.Replace("{{", "").Replace("}}", "")
    return out
end function

' Word-wrap a paragraph into lines of at most maxChars characters.
function oremusWrapLines(text as string, maxChars as integer) as object
    result = []
    if text = invalid or text = "" then return result
    cleaned = oremusCleanText(text)
    paragraphs = cleaned.Split(Chr(10))
    for each para in paragraphs
        trimmed = para.Trim()
        if trimmed = ""
            result.Push("")
        else
            words = trimmed.Split(" ")
            cur = ""
            for each w in words
                if w = "" then continue for
                if cur = ""
                    cur = w
                else if Len(cur) + 1 + Len(w) <= maxChars
                    cur = cur + " " + w
                else
                    result.Push(cur)
                    cur = w
                end if
            end for
            if cur <> "" then result.Push(cur)
        end if
    end for
    return result
end function

' Paginate plain text into an array of page strings.
function oremusPaginateText(text as string, maxChars as integer, maxLines as integer) as object
    wrapped = oremusWrapLines(text, maxChars)
    pages = []
    if wrapped.Count() = 0
        pages.Push("")
        return pages
    end if
    cur = []
    for each ln in wrapped
        if cur.Count() = 0 and ln = "" then continue for
        cur.Push(ln)
        if cur.Count() >= maxLines
            pages.Push(cur.Join(Chr(10)))
            cur = []
        end if
    end for
    if cur.Count() > 0 then pages.Push(cur.Join(Chr(10)))
    if pages.Count() = 0 then pages.Push("")
    return pages
end function

' Convert one OfficeLine entry (string, 0, or typed array) into display text.
function oremusOfficeLineToText(entry as dynamic) as string
    if entry = invalid then return ""
    t = type(entry)
    if t = "roString" or t = "String" then return oremusCleanText(entry)
    if t = "roInt" or t = "Integer" then return ""
    if t = "roArray"
        cnt = entry.Count()
        if cnt < 2 then return ""
        kind = entry[0]
        if kind = "h"
            if cnt >= 3 and entry[2] <> "" then return UCase(oremusCleanText(entry[1])) + " (" + oremusCleanText(entry[2]) + ")"
            return UCase(oremusCleanText(entry[1]))
        else if kind = "m" and cnt >= 3
            return oremusCleanText(entry[1]) + " " + oremusCleanText(entry[2])
        else
            return oremusCleanText(entry[1])
        end if
    end if
    return ""
end function

function oremusFlattenCell(cell as dynamic) as object
    out = []
    if type(cell) <> "roArray" then return out
    for each item in cell
        txt = oremusOfficeLineToText(item)
        if txt = ""
            if out.Count() > 0 and out[out.Count() - 1] <> "" then out.Push("")
        else
            out.Push(txt)
        end if
    end for
    return out
end function

' Paginate OfficeRow[] (each row is [laLines[], enLines[]]) into book pages.
' Each page is { left: string, right: string }. In single-column mode, right is "".
function oremusPaginateOffice(rows as object, mode as string, maxLines as integer) as object
    pages = []
    if rows = invalid or rows.Count() = 0
        pages.Push({ left: "", right: "" })
        return pages
    end if

    if mode = "both"
        maxChars = 44
        leftBuf = []
        rightBuf = []
        for each row in rows
            laFlat = oremusFlattenCell(row[0])
            enFlat = oremusFlattenCell(row[1])
            laWrapped = []
            enWrapped = []
            for each ln in laFlat
                if ln = ""
                    laWrapped.Push("")
                else
                    for each wl in oremusWrapLines(ln, maxChars)
                        laWrapped.Push(wl)
                    end for
                end if
            end for
            for each ln in enFlat
                if ln = ""
                    enWrapped.Push("")
                else
                    for each wl in oremusWrapLines(ln, maxChars)
                        enWrapped.Push(wl)
                    end for
                end if
            end for
            rowHeight = laWrapped.Count()
            if enWrapped.Count() > rowHeight then rowHeight = enWrapped.Count()
            if rowHeight = 0 then continue for

            ' Pad both columns of this row to the same line height so verses stay aligned.
            while laWrapped.Count() < rowHeight
                laWrapped.Push("")
            end while
            while enWrapped.Count() < rowHeight
                enWrapped.Push("")
            end while

            idx = 0
            while idx < rowHeight
                if leftBuf.Count() >= maxLines
                    pages.Push({ left: leftBuf.Join(Chr(10)), right: rightBuf.Join(Chr(10)) })
                    leftBuf = []
                    rightBuf = []
                end if
                leftBuf.Push(laWrapped[idx])
                rightBuf.Push(enWrapped[idx])
                idx = idx + 1
            end while
            if leftBuf.Count() > 0 and leftBuf.Count() < maxLines
                leftBuf.Push("")
                rightBuf.Push("")
            end if
        end for
        if leftBuf.Count() > 0
            pages.Push({ left: leftBuf.Join(Chr(10)), right: rightBuf.Join(Chr(10)) })
        end if
    else
        maxChars = 92
        colIdx = 1
        if mode = "latin" then colIdx = 0
        buf = []
        for each row in rows
            flat = oremusFlattenCell(row[colIdx])
            for each ln in flat
                if ln = ""
                    if buf.Count() > 0 and buf.Count() < maxLines then buf.Push("")
                else
                    for each wl in oremusWrapLines(ln, maxChars)
                        if buf.Count() >= maxLines
                            pages.Push({ left: buf.Join(Chr(10)), right: "" })
                            buf = []
                        end if
                        buf.Push(wl)
                    end for
                end if
            end for
            if buf.Count() > 0 and buf.Count() < maxLines then buf.Push("")
        end for
        if buf.Count() > 0
            pages.Push({ left: buf.Join(Chr(10)), right: "" })
        end if
    end if

    if pages.Count() = 0 then pages.Push({ left: "", right: "" })
    return pages
end function
