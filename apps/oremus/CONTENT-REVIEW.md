# Oremus content review: 2026–2040

This is a record of the shipped data, not a ruling on what should be celebrated. Check disagreements against the
chapel's books before changing anything. `content/src/calendar.test.ts` checks the files offline without running the
generator: `pnpm --filter @oremus/web exec vitest run ../content/src/calendar.test.ts` from the repository root.

## Source baseline

- Calendar: SSPX Ordo, United States (`civitates-foederatae`), English and Latin responses in `content/data/ordo/`.
- Masses: [Divinum Officium at 67bb4f9916ac7b1200d7205783280dfda0f315b9](https://github.com/DivinumOfficium/divinum-officium/commit/67bb4f9916ac7b1200d7205783280dfda0f315b9),
  `missa.pl`, `Rubrics 1960 - 1960`, Latin and English, except for the eight US Masses and the 55 Masses put together
  below. All 15 local year caches record this same commit.
- Full Mass: the same revision supplies 5,610 forms for all 5,479 dates. On the 55 dates below, the order of Mass is
  the engine's printing named for each feast, with that feast's propers set in place of the printing's own. The reader
  includes the engine's linked Communion text inline with its omission note. Compare the full order with the missal as
  well as checking titles and Gospel references against the propers.
- Roman Office: `officium.pl`, `command=prayOmnes`, same revision and rubrics, 43,832 hours in Latin and English.
  Check each hour's own title, particularly first Vespers (e.g. 2026-12-24). The US calendar is not a substitute
  for the engine's Office. Coverage tests do not certify the text or its agreement with the chapel's books.
- `content/src/missal.ts` pins that commit. A different or edited checkout stops the build. Preserve any edits by
  moving `content/.cache/divinum-officium` aside before trying again. Review the source diff, the adjustments below,
  the generated content diff and all exceptions together before accepting a new pin.

## Source checks for local Masses

The cached years contain calendar records, not Mass texts. For the checks below, request
`https://ordo.fsspx.org/api/v1/calendar/Y/M/D/texts?lang=en&source=civitates-foederatae` (also `lang=la`, unpadded
month and day). Check `day.date`, `celebration` and `texts.missa.items`. These are propers, not the full bilingual
order. For the 55 dates below the build keeps both answers in `content/data/ordo/texts/` (`<date>.json` English,
`<date>-la.json` Latin; delete one to fetch it again) and reads them. For the North American Martyrs it does not.

**North American Martyrs (5156): linked on September 26 in 2028, 2029, 2030, 2033, 2034, 2035, 2039 and 2040.**
The pinned `web/www/Tabulae/Kalendaria/NC.txt` assigns `Sancti/09-26n` with `09-26`. For just these dates, both
generators use `missa.pl` with `version=Rubrics 1960 - 2020 USA` on the actual date. The general calendar gives a
feria instead. Both language caches must name celebration 5156 and commemoration 387, not the reverse. No change to
the Ordo or Office. All eight live responses had identical Mass items within each language. Compare the Latin lesson
(2 Cor 12:11–15), Luke 6:17–23, Common preface and commemoration of Cyprian and Justina. The English API lacks the
lesson and postcommunion; both are in the pinned Mass. **Review:** the engine heading says III class, the US Ordo II;
the app retains the Ordo's II. The Latin Collect differs in wording and the order of the martyrs' names. The engine
text is not a transcription of the Ordo. Check against the chapel's US supplement.

**Masses put together for 55 dates (`content/src/local-masses.ts`).** On these dates the Ordo keeps a feast that the
engine does not print under the 1960 rubrics; it prints the feria, the Sunday or another saint instead. There is one rule
per feast. It holds only on the dates it lists, and only while both language answers name its celebration id, source
and rank and the one commemoration listed for that date. Otherwise the build stops, as it does if any other date carries
such a Mass. Every part is the engine's text or the Ordo's. The build compares the Ordo's Latin with every Collect,
Secret, Postcommunion and preface and with the Gospel reference, and stops where they differ. Where the Ordo gives a
part in Latin only, Oremus uses the engine's English only when the engine's Latin is the same text after folding
accents, æ/ae, capitals, punctuation and spacing. Otherwise the English column reads "The Ordo gives this text in Latin
only." above the Latin. For each feast, the build prints the parts with English taken from the engine, the parts left
Latin-only, and the parts where the engine's Latin is not the Ordo's word for word. The Ordo gives no Gloria or Creed
flag, so both come from the engine's order named for each feast.

- **Our Lady of the Seven Sorrows in Passiontide (2127, Society, I class): 15 dates.** These are the Fridays of Passion
  Week, commemorating the feria (507), and 2027-03-20 and 2032-03-20, commemorating the Saturday (508).
  - The Mass is the engine's Seven Sorrows (`Sancti/09-15`, as `Rubrics 1960 - 1960` prints it for 2026-09-15), with
    its Gloria, Creed and preface of Our Lady.
  - Its Gradual, Tract and Sequence are the Passiontide form from the engine's `Divino Afflatu - 1954` printing of
    2026-03-27. That printing spells with j.
  - The Collect, Secret and Postcommunion of the feria or Saturday come from the engine's 1960 Mass of the date, under
    the Ordo's heading.
  - Lesson Judith 13:22–25, Gospel John 19:25–27. No English comes from the engine and nothing is Latin-only.
  - **Not the Ordo's word for word:**
    - The Ordo has a Gradual and a Sequence but no Tract ("Stabat sancta María… O vos omnes…").
    - The Ordo ends the Sequence "Amen. Allelúia."; the engine's Passiontide form ends "Amen.".
    - The engine has "genitrix" and "valida" where the Ordo has "genetrix" and "valide".
  - **Check** the Tract, the closing Alleluia, the Gloria and the Creed against the chapel's missal.
- **Seven Sorrows on Sunday 2030-09-15 (2126, Society, I class): 1 date,** commemorating Sunday XIV after Pentecost
  (109).
  - The Mass is the same 1960 printing of the feast, whole, with its Gloria, Creed and preface of Our Lady.
  - The Sunday's Collect, Secret and Postcommunion come from the engine's Mass of the date, under the Ordo's heading.
  - Gospel John 19:25–27. No English comes from the engine and nothing is Latin-only.
  - **Not the Ordo's word for word:** the engine's Gradual verse has the misprint "capift" for "capit", and the Ordo's
    Alleluia verse ends with one more "Allelúia".
  - **Check** the Sunday's commemoration against the chapel's missal.
- **St Pius X on a Sunday (2124, Society, I class): 2 dates.** 2028-09-03 commemorates Sunday XIII after Pentecost
  (108) and 2034-09-03 commemorates Sunday XIV (109).
  - The propers are the engine's Pius X (`Sancti/09-03`, its 1960 printing for 2026-09-03).
  - The order is the engine's 1960 printing of the date itself, the Sunday, with Gloria, Creed and the preface of the
    Trinity, which is also the Ordo's preface.
  - The Sunday's prayers are the commemoration, under the Ordo's heading.
  - Gospel John 21:15–17. No English comes from the engine and nothing is Latin-only.
  - **Not the Ordo's word for word:** the engine's Gradual reads "Annuntiávi iustítiam tuam" where the Ordo has
    "iustítiam"; its Gospel reads "dicit Iesus" where the Ordo has "Dixit Iesus"; its Communion reads "Caro enim mea"
    where the Ordo has "Caro mea". The English shown follows the engine's Latin.
  - **Check** those three texts, the Creed and the Sunday preface against the 1962 missal.
- **St Philip of Jesus (5170, US, III class): 13 dates,** commemorating St Agatha (185).
  - Every proper is the Ordo's own Latin and English: the Introit, the Collect, Lesson Gal 6:14–18, the Gradual, the
    Gospel Matt 16:24–27, the Offertory, the Secret, the Communion and the Postcommunion.
  - The Gradual has an Alleluia on 7 dates and a Tract on the 6 in Septuagesima: 2026, 2027, 2029, 2032, 2035 and 2037.
  - Agatha's commemoration stands under the Ordo's heading.
  - These propers are set in the engine's 1960 order of the date, printed for St Agatha: Gloria, no Creed, and the
    Common preface, which is also the Ordo's preface.
  - No English comes from the engine and nothing is Latin-only.
  - **Check** the propers against a printed US supplement, since the Ordo's site is the only source for them, and check
    the Gloria without a Creed.
- **St Turibius of Mogrovejo (5172, US, III class): 11 dates,** commemorating St Peter Canisius (230).
  - The Ordo's propers are set in the engine's 1960 order of the date, printed for St Peter Canisius: Gloria, no Creed,
    and the Common preface, which is also the Ordo's preface.
  - The English is the Ordo's for the Introit, the Paschal Alleluias, the Gospel Matt 25:14–23, the Offertory, the
    feast's Secret and the Communion.
  - The English of St Peter Canisius's Collect, Secret and Postcommunion is the engine's, because its Latin is the same
    text. Those are the order's own prayers.
  - **Latin only:**
    - The Collect: the engine's nearest Collect is St Charles's, with another name.
    - The Lesson, Ecclus 50:1–11, 13–14: it is in no Mass file.
    - The Postcommunion: the engine's is the Common's, with "N.".
  - The English heading "Commemoration of St. Peter Canisius Confessor and Doctor of the Church (omitted at a sung
    Mass)" is put together from the Ordo's own English: the saint's name as its day record gives it, and the rubric as
    the Ordo prints it on 5 February and 24 July. The Ordo's English answer for this date has no commemoration heading.
  - **Check:**
    - an English text of the three Latin-only parts, from a printed US supplement
    - that heading
    - the Gloria without a Creed
- **St Francis Solanus (5173, US, III class): 13 dates,** commemorating St Christina (312).
  - The Ordo's propers are set in the engine's order of the date under `Rubrics 1960 - 2020 USA`, printed for St Sharbel
    Makhluf: Gloria, no Creed, and the Common preface, which is also the Ordo's preface. Under the general 1960
    rubrics, the engine prints a feria, or Our Lady on Saturday.
  - Everything is the Ordo's Latin and English, Gospel Mark 16:15–18, except the English of the Introit. That is the
    engine's, because its Latin is the same text; it is the order's own Introit, for St Sharbel.
  - **Check** the propers against a printed US supplement, and check the Gloria without a Creed.

## Dates whose Mass is put together

All 5,479 dates link a Mass with a readable Gospel or Passion. On these 55 dates (37 US, 18 Society), the engine's own
Mass for the date is another feast's. Oremus shows the Mass put together above instead. The table pairs the English
calendar label with the title of the engine's own Mass, which is not shown. Dates are civil dates, not recurring rules.

| SSPX Ordo | Engine's own Mass of the date (not shown) | Dates |
| --- | --- | --- |
| Our Lady of the Seven Sorrows | Feria Sexta infra Hebdomadam Passionis | 2026-03-27, 2028-04-07, 2029-03-23, 2030-04-12, 2031-04-04, 2033-04-08, 2034-03-31, 2035-03-16, 2036-04-04, 2037-03-27, 2038-04-16, 2039-04-01, 2040-03-23 |
| Our Lady of the Seven Sorrows | Sabbato infra Hebdomadam Passionis | 2027-03-20, 2032-03-20 |
| Seven Sorrows of the Blessed Virgin Mary | Dominica XIV Post Pentecosten III. Septembris | 2030-09-15 |
| St. Francis Solanus | Feria quarta infra Hebdomadam VI post Octavam Pentecostes | 2030-07-24 |
| St. Francis Solanus | Feria quinta infra Hebdomadam VII post Octavam Pentecostes | 2031-07-24, 2036-07-24 |
| St. Francis Solanus | Feria secunda infra Hebdomadam VII post Octavam Pentecostes | 2028-07-24 |
| St. Francis Solanus | Feria secunda infra Hebdomadam VIII post Octavam Pentecostes | 2034-07-24 |
| St. Francis Solanus | Feria sexta infra Hebdomadam VIII post Octavam Pentecostes | 2026-07-24, 2037-07-24 |
| St. Francis Solanus | Feria tertia infra Hebdomadam IX post Octavam Pentecostes | 2029-07-24, 2040-07-24 |
| St. Francis Solanus | Feria tertia infra Hebdomadam X post Octavam Pentecostes | 2035-07-24 |
| St. Francis Solanus | Sanctæ Mariæ Sabbato | 2027-07-24, 2032-07-24, 2038-07-24 |
| St. Philip of Jesus | S. Agathæ Virginis et Martyris | 2026-02-05, 2027-02-05, 2028-02-05, 2029-02-05, 2030-02-05, 2031-02-05, 2032-02-05, 2033-02-05, 2035-02-05, 2036-02-05, 2037-02-05, 2038-02-05, 2039-02-05 |
| St. Pius X | Dominica XIII Post Pentecosten I. Septembris | 2028-09-03 |
| St. Pius X | Dominica XIV Post Pentecosten I. Septembris | 2034-09-03 |
| St. Turibius of Mogrovejo | S. Petri Canisii Confessoris et Ecclesiæ Doctoris | 2026-04-27, 2027-04-27, 2028-04-27, 2029-04-27, 2032-04-27, 2033-04-27, 2034-04-27, 2035-04-27, 2037-04-27, 2039-04-27, 2040-04-27 |

`content/src/build.ts` skips the title comparison for `ecclesia` and accepts one shared non-common Latin word for other
sources. A date that fails the comparison loses its Mass, and the build lists that date. No date fails now, and all
1,302 distinct Mass files are linked. A shared word is not proof that a date's Mass is the Ordo's.

## Checks for a human

1. **Hand adjustments, not verbatim engine output.** Compare `to1962` in `content/src/missal.ts` with the intended
   missal. Across linked dates it substitutes 412 prefaces on 398 dates. `de Adventu` becomes `de sanctissima Trinitate`
   57 times or `Communis` 298 times. `de S. Ioannis Baptistæ` (15), `in Dedicatione Ecclesiae` (27) and
   `de Sanctissimo Sacramento` (15) become `Communis`. The code tests whether the Latin title begins with `Dominica`,
   not the weekday. Compare 2026-11-29 and 2026-12-01. It also drops 5,145 untitled parts on 5,074 linked dates when
   the Latin opens with “Communicántes, et memóriam venerántes, in primis”. Verify these are ordinary, not proper,
   Communicantes. Counts are per form and date, not per distinct file. Record book and page references before revising.
2. **Reading selection.** `content/src/readings.ts` takes the last form and last Gospel or Passion. Compare Ember
   Saturday (2026-02-28), Palm Sunday (2026-03-29), Holy Thursday (2026-04-02, `Joann 13:1-15`), All Souls
   (2026-11-02) and Christmas (2026-12-25). A file's title comes from the first form even when Today uses the last.
   Good Friday has a Passion but no extracted Collect in all 15 years. The tests check presence and selected references,
   not the completeness or translation of every reading.
3. **Observances.** The build takes fast and abstinence from `observances.fsspx` and holy days from `ofPrecept`.
   Check the intended labels and practice against the chapel; do not infer observances from the date.
4. **Children's stories.** All dates have a direct entry (561 distinct feast labels). Three of 564 feast entries are
   unused: `I Sunday after Easter`, `I Sunday after Pentecost`, `III Sunday after Epiphany (Transferred)`. Check these
   names against the Ordo before renaming or removing anything. Coverage does not certify the stories' accuracy.
5. **Day pictures.** All 5,479 dates have selections. Review the [later matches and exceptions](content/src/pictures.md). Of 217
   catalogued pictures, `108`, `139` and `209` are unused. [Picture sources](content/data/picture-sources.md) trace all 46 BnF
   pictures to their folio and Gallica page, and the holders of `118`, `140` and the five `saint-*.jpg` paintings. Still open:
   `122` has no holder and `222` no artist; `saint-agnes.jpg` was matched against photographs, not a holder record; `200`,
   `203`, `209`, `215` and `220` omit the engraver or second illuminator the BnF names; `4`, `12`, `318`, `319` and `333` name
   no artist; `22` names no holder; `210` may show the anointing at Bethany. A file and matching dimensions do not establish
   attribution or rights.
6. **Irish.** Have an Irish reader compare the prayers and Rosary responses against the [scans](content/data/irish-sources.md),
   including accents, dotted consonants, abbreviations and response breaks. Missing Irish texts remain in English.
