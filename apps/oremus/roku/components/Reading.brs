function storyFor(day as object, stories as object) as string
    story = stories.feasts[day.feast]
    if story = invalid and day.sunday <> invalid then story = stories.feasts[day.sunday]
    if story = invalid then story = stories.seasons[day.season]
    if GetInterface(story, "ifString") = invalid then return "Story unavailable"
    return story
end function

function rankFor(day as object, names as object) as string
    rank = names.ranks[day.rank] + " · " + names.colors[day.color]
    if day.holyDay then rank += " · US Holy Day of Obligation"
    if day.abstinence then rank += " · SSPX Abstinence"
    if day.fast then rank += " · SSPX Fast"
    return rank
end function

function dateIndex(dates as object, today as string) as integer
    index = 0
    while index < dates.count() - 1 and dates[index] < today
        index++
    end while
    return index
end function
