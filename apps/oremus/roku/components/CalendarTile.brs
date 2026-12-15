sub renderTile()
    item = m.top.itemContent
    if item = invalid then return
    label = m.top.findNode("number")
    label.text = item.title
    label.color = item.ink
    if m.top.focusPercent >= 0.5
        label.text = "[" + item.title + "]"
        label.color = item.selectedInk
    end if
end sub
