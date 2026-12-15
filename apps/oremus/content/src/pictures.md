# Day picture choices, 2029–2040

`../data/day-pictures.json` keeps the original 1,096 dated selections under `days`. The three other selection tables
name each later occasion explicitly, using the Ordo's feast and title, not its civil date or commemorations. A feast
can recur in different seasons. Other occasions also require the same kind and season: for example, the Ordo has both
a feria and a vigil called “Saturday after the Ascension”. Where several pictures fit, the UTC day number rotates
through them. An unlisted occasion gets no picture.

- `repeats` (3,663 dates): pictures already selected for that occasion in 2026–2028. Six Saturdays of Our Lady after
  Epiphany reuse the Virgin and Child from the same Marian occasion in Epiphany.
- `standIns` (465 dates): 55 saints' feasts and the vigil of St. Lawrence use approved group pictures, not portraits
  of other saints. Eight feasts have no earlier dated selection: St. Casimir, Sts. Perpetua and Felicity, St. John of
  God, St. Frances of Rome, St. Isidore of Seville, St. Vincent Ferrer, St. Leo the Great and St. Francis Caracciolo.
  For the others these groups replace less specific scenes. `stand-ins.ts` checks the kind of saint.
- `seasonal` (255 dates): 203 ferias and four Sundays have no prior selection for that occasion in that season. The
  Sundays are IV Sunday after Epiphany (Transferred) and VI Sunday after Epiphany. The remaining 48 dates use a
  more relevant picture already selected in the same season: the Resurrection for V Sunday after Easter, Christ for
  Wednesday and Friday after IV Sunday after Easter, prayer to the Holy Spirit for Feria V after the Ascension,
  the Virgin and Child for Lourdes and the Immaculate Heart, and the Holy Apostles showing Peter and Paul for the
  dedication of their basilicas.

All 4,383 later dates have a selection. These are illustrations, not claims that a group image portrays a particular
saint. No new pictures or credits were added; the catalogue's existing attribution and rights review still applies.
