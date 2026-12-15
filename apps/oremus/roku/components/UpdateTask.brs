sub init()
    m.top.functionName = "checkUpdates"
end sub

function fetchUpdate(url as string) as string
    port = CreateObject("roMessagePort")
    transfer = CreateObject("roUrlTransfer")
    transfer.setMessagePort(port)
    transfer.setCertificatesFile("common:/certs/ca-bundle.crt")
    transfer.initClientCertificates()
    transfer.setUrl(url)
    if not transfer.asyncGetToString() then return ""
    response = wait(15000, port)
    if response = invalid
        transfer.asyncCancel()
        return ""
    end if
    if response.getResponseCode() <> 200 then return ""
    return response.getString()
end function

function verifiedEdition(pointer as object, body as string) as dynamic
    if len(body) <> pointer.bytes then return invalid
    bytes = CreateObject("roByteArray")
    bytes.fromAsciiString(body)
    digest = CreateObject("roEVPDigest")
    if digest.setup("sha256") <> 0 then return invalid
    if lcase(digest.process(bytes)) <> pointer.sha256 then return invalid
    return decodeEdition(body, m.baseline, pointer.revision)
end function

function cachedEdition(path as string, current as integer) as dynamic
    try
        stored = ReadAsciiFile(path)
        separator = instr(1, stored, chr(10))
        if separator < 2 or separator > 256 then return invalid
        pointer = ParseJson(left(stored, separator - 1))
        if not validPointer(pointer, current) then return invalid
        return verifiedEdition(pointer, mid(stored, separator + 1))
    catch problem
        return invalid
    end try
end function

sub checkUpdates()
    m.baseline = right(m.top.base, 16)
    root = left(m.top.base, len(m.top.base) - 16) + "updates/v1/" + m.baseline + "/"
    active = { revision: 0, version: m.baseline, files: {} }
    slots = ["cachefs:/oremus-v1-a", "cachefs:/oremus-v1-b"]
    destination = slots[0]
    for index = 0 to 1
        candidate = cachedEdition(slots[index], active.revision)
        if candidate <> invalid
            active = candidate
            destination = slots[1 - index]
        end if
    end for
    m.top.edition = active
    try
        header = fetchUpdate(root + "roku.json")
        if header = "" or len(header) > 255 then return
        pointer = ParseJson(header)
        if not validPointer(pointer, active.revision) then return
        body = fetchUpdate(root + pointer.sha256 + ".json")
        if verifiedEdition(pointer, body) = invalid then return
        WriteAsciiFile(destination, header + chr(10) + body)
    catch problem
        return
    end try
end sub
