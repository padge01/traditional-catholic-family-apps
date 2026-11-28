sub init()
    m.top.functionName = "executeRequest"
    m.cache = {}
end sub

function fetchJsonCached(url as string) as dynamic
    if m.cache.DoesExist(url) then return m.cache[url]
    req = CreateObject("roUrlTransfer")
    req.setCertificatesFile("common:/certs/ca-bundle.crt")
    req.initClientCertificates()
    req.enableEncodings(true)
    req.addHeader("Accept", "application/json")
    req.setUrl(url)
    body = req.getToString()
    if body = invalid or body = "" then return invalid
    parsed = ParseJson(body)
    if parsed <> invalid then m.cache[url] = parsed
    return parsed
end function

function resolveBreviaryCell(parts as dynamic, common as object) as object
    out = []
    if type(parts) <> "roArray" then return out
    for each part in parts
        pt = type(part)
        if pt = "roString" or pt = "String"
            if common <> invalid and common.DoesExist(part)
                for each ln in common[part]
                    out.Push(ln)
                end for
            end if
        else if pt = "roArray"
            for each ln in part
                out.Push(ln)
            end for
        end if
    end for
    return out
end function

function buildMassRows(laMass as dynamic, enMass as dynamic) as object
    rows = []
    lead = laMass
    if lead = invalid then lead = enMass
    if lead = invalid or lead.parts = invalid then return rows

    laMap = {}
    if laMass <> invalid and laMass.parts <> invalid
        for each p in laMass.parts
            laMap[p.key] = p
        end for
    end if
    enMap = {}
    if enMass <> invalid and enMass.parts <> invalid
        for each p in enMass.parts
            enMap[p.key] = p
        end for
    end if

    for each p in lead.parts
        k = p.key
        laLines = []
        enLines = []
        if laMap.DoesExist(k)
            lp = laMap[k]
            if lp.title <> invalid and lp.title <> ""
                if lp.cite <> invalid and lp.cite <> ""
                    laLines.Push(["h", lp.title, lp.cite])
                else
                    laLines.Push(["h", lp.title])
                end if
            end if
            for each ln in lp.lines
                laLines.Push(ln)
            end for
        end if
        if enMap.DoesExist(k)
            ep = enMap[k]
            if ep.title <> invalid and ep.title <> ""
                if ep.cite <> invalid and ep.cite <> ""
                    enLines.Push(["h", ep.title, ep.cite])
                else
                    enLines.Push(["h", ep.title])
                end if
            end if
            for each ln in ep.lines
                enLines.Push(ln)
            end for
        end if
        if laLines.Count() > 0 or enLines.Count() > 0
            rows.Push([laLines, enLines])
        end if
    end for
    return rows
end function

sub executeRequest()
    req = m.top.request
    base = m.top.mediaBase
    if req = invalid or base = invalid or base = "" then return

    kind = req.kind
    dateStr = req.date
    yearStr = Left(dateStr, 4)
    mmdd = Mid(dateStr, 6, 5)

    if kind = "breviary"
        hourIdx = req.hourIdx
        yearTable = fetchJsonCached(base + "/breviary/" + yearStr + ".json")
        if yearTable = invalid or not yearTable.DoesExist(mmdd)
            m.top.response = { ok: false, kind: kind, date: dateStr, hourIdx: hourIdx, err: "Breviary unavailable for " + dateStr }
            return
        end if
        dayObj = yearTable[mmdd]
        if dayObj.h = invalid or hourIdx < 0 or hourIdx >= dayObj.h.Count()
            m.top.response = { ok: false, kind: kind, date: dateStr, hourIdx: hourIdx, err: "Hour not found" }
            return
        end if
        hid = dayObj.h[hourIdx]
        dir = LCase(Left(hid, 2))
        rawRows = fetchJsonCached(base + "/breviary/h/" + dir + "/" + hid + ".json")
        common = fetchJsonCached(base + "/breviary/common.json")
        if rawRows = invalid or common = invalid
            m.top.response = { ok: false, kind: kind, date: dateStr, hourIdx: hourIdx, err: "Check your Wi-Fi connection to load the Breviary." }
            return
        end if
        resolved = []
        for each r in rawRows
            resolved.Push([resolveBreviaryCell(r[0], common), resolveBreviaryCell(r[1], common)])
        end for
        m.top.response = { ok: true, kind: kind, date: dateStr, hourIdx: hourIdx, rows: resolved }
    else if kind = "mass"
        massIdx = req.massIdx
        yearTable = fetchJsonCached(base + "/missal/" + yearStr + ".json")
        if yearTable = invalid or not yearTable.DoesExist(mmdd)
            m.top.response = { ok: false, kind: kind, date: dateStr, massIdx: massIdx, err: "Mass readings unavailable for " + dateStr }
            return
        end if
        ref = yearTable[mmdd]
        laStored = invalid
        enStored = invalid
        if ref.la <> invalid
            laDir = LCase(Left(ref.la, 2))
            laStored = fetchJsonCached(base + "/missal/m/" + laDir + "/" + ref.la + ".json")
        end if
        if ref.en <> invalid
            enDir = LCase(Left(ref.en, 2))
            enStored = fetchJsonCached(base + "/missal/m/" + enDir + "/" + ref.en + ".json")
        end if
        if laStored = invalid and enStored = invalid
            m.top.response = { ok: false, kind: kind, date: dateStr, massIdx: massIdx, err: "Check your Wi-Fi connection to load Mass readings." }
            return
        end if
        massCount = 1
        massNames = []
        if enStored <> invalid and enStored.masses <> invalid
            massCount = enStored.masses.Count()
            for each ms in enStored.masses
                massNames.Push(ms.name)
            end for
        else if laStored <> invalid and laStored.masses <> invalid
            massCount = laStored.masses.Count()
            for each ms in laStored.masses
                massNames.Push(ms.name)
            end for
        end if
        if massIdx >= massCount then massIdx = 0
        laM = invalid
        enM = invalid
        if laStored <> invalid and laStored.masses <> invalid and massIdx < laStored.masses.Count() then laM = laStored.masses[massIdx]
        if enStored <> invalid and enStored.masses <> invalid and massIdx < enStored.masses.Count() then enM = enStored.masses[massIdx]
        rows = buildMassRows(laM, enM)
        m.top.response = { ok: true, kind: kind, date: dateStr, massIdx: massIdx, massNames: massNames, rows: rows }
    end if
end sub
