function sbPad2(n as integer) as string
    if n < 10 then return "0" + n.ToStr()
    return n.ToStr()
end function

function sbFormatTime(sec as integer) as string
    if sec < 0 then sec = 0
    mins = Int(sec / 60)
    remSec = sec mod 60
    return mins.ToStr() + ":" + sbPad2(remSec)
end function

function sbMinutesLabel(sec as dynamic) as string
    if sec = invalid then return ""
    m = Int((sec + 30) / 60)
    if m < 1 then m = 1
    return m.ToStr() + " min"
end function

function sbClean(s as dynamic) as string
    if s = invalid then return ""
    return s.Replace("—", " - ").Replace("–", "-")
end function
