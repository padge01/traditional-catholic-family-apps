sub init()
    m.top.functionName = "loadBook"
end sub

' The site's own copy first; an older edition keeps the books that have since changed in its own folder. Only a copy
' whose SHA-256 matches the active edition's inventory is read.
function download(path as string) as dynamic
    expected = m.hashes[path]
    if expected = invalid then return invalid
    for each url in bookSources(m.root, m.base, path)
        text = fetchText(url)
        if text <> invalid and sha256(text) = expected then return ParseJson(text)
    end for
    return invalid
end function

function fetchText(url as string) as dynamic
    port = CreateObject("roMessagePort")
    transfer = CreateObject("roUrlTransfer")
    transfer.setMessagePort(port)
    transfer.setCertificatesFile("common:/certs/ca-bundle.crt")
    transfer.initClientCertificates()
    transfer.enableEncodings(true)
    transfer.setUrl(url)
    if not transfer.asyncGetToString() then return invalid
    response = wait(15000, port)
    if response = invalid
        transfer.asyncCancel()
        return invalid
    end if
    if response.getResponseCode() <> 200 then return invalid
    return response.getString()
end function

function sha256(text as string) as string
    bytes = CreateObject("roByteArray")
    bytes.fromAsciiString(text)
    digest = CreateObject("roEVPDigest")
    if digest.setup("sha256") <> 0 then return ""
    return lcase(digest.process(bytes))
end function

sub loadBook()
    result = invalid
    try
        result = openBook(m.top.request)
    catch problem
        result = invalid
    end try
    if result = invalid then result = { message: "Book unavailable. Check the connection, then press OK to retry.", retry: true }
    m.top.result = result
end sub
