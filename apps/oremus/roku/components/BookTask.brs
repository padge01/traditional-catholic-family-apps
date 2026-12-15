sub init()
    m.top.functionName = "loadBook"
end sub

function download(path as string) as dynamic
    expected = m.hashes[path]
    if expected = invalid then return invalid
    port = CreateObject("roMessagePort")
    transfer = CreateObject("roUrlTransfer")
    transfer.setMessagePort(port)
    transfer.setCertificatesFile("common:/certs/ca-bundle.crt")
    transfer.initClientCertificates()
    transfer.enableEncodings(true)
    transfer.setUrl(m.base + "/" + path)
    if not transfer.asyncGetToString() then return invalid
    response = wait(15000, port)
    if response = invalid
        transfer.asyncCancel()
        return invalid
    end if
    if response.getResponseCode() <> 200 then return invalid
    text = response.getString()
    bytes = CreateObject("roByteArray")
    bytes.fromAsciiString(text)
    digest = CreateObject("roEVPDigest")
    if digest.setup("sha256") <> 0 then return invalid
    if lcase(digest.process(bytes)) <> expected then return invalid
    return ParseJson(text)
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
