# Oremus content review: 2026–2040

This is a record of the shipped data, not a ruling on what should be celebrated. Check disagreements against the
chapel's books before changing anything. `content/src/calendar.test.ts` checks the files offline without running the
generator: `pnpm --filter @oremus/web exec vitest run ../content/src/calendar.test.ts` from the repository root.

## Source baseline

- Calendar: SSPX Ordo, United States (`civitates-foederatae`), English and Latin responses in `content/data/ordo/`.
- Masses: [Divinum Officium at 67bb4f9916ac7b1200d7205783280dfda0f315b9](https://github.com/DivinumOfficium/divinum-officium/commit/67bb4f9916ac7b1200d7205783280dfda0f315b9),
  `missa.pl`, `Rubrics 1960 - 1960`, Latin and English, except for the eight US Masses below. All 15 local year caches
  record this same commit. The rebuild used those caches plus fresh US engine output, preserving all 5,416 earlier links.
- Full Mass: the same revision supplies 5,555 forms for the 5,424 linked dates. The reader includes the engine's
  linked Communion text inline with its omission note. Compare the full order with the missal as well as checking
  titles and Gospel references against the propers.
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
order. The build does not import them or supply missing parts from a different day.

**North American Martyrs (5156): linked on September 26 in 2028, 2029, 2030, 2033, 2034, 2035, 2039 and 2040.**
The pinned `web/www/Tabulae/Kalendaria/NC.txt` assigns `Sancti/09-26n` with `09-26`. For just these dates, both
generators use `missa.pl` with `version=Rubrics 1960 - 2020 USA` on the actual date. The general calendar gives a
feria instead. Both language caches must name celebration 5156 and commemoration 387, not the reverse. No change to
the Ordo or Office. All eight live responses had identical Mass items within each language. Compare the Latin lesson
(2 Cor 12:11–15), Luke 6:17–23, Common preface and commemoration of Cyprian and Justina. The English API lacks the
lesson and postcommunion; both are in the pinned Mass. **Review:** the engine heading says III class, the US Ordo II;
the app retains the Ordo's II. The Latin Collect differs in wording and the order of the martyrs' names. The engine
text is not a transcription of the Ordo. Check against the chapel's US supplement.

**Not linked:**

- **Philip of Jesus (5170):** 2026-02-05 has bilingual Ordo propers (Matt 16:24–27), but the pinned Mass is Agatha's;
  no Philip of Jesus Mass in the pinned Latin/English files. Agatha is the Ordo commemoration.
- **Passiontide Seven Sorrows (2127):** 2026-03-27 and transferred 2027-03-20 have John 19:25–27; the English API
  lacks the preface. `Tempora/Quad5-5` contains feast texts, but the 1960 engine prints the feria, not this feast.
  The Friday file's ferial commemoration cannot stand in for the transferred Saturday's.
- **Turibius (5172):** 2026-04-27 has Matt 25:14–23 but no English Collect, lesson, preface or postcommunion in the
  API. `Sancti/03-23n` is a March entry pointing to a common, not this Mass with Peter Canisius commemorated.
- **Francis Solanus (5173):** 2026-07-24 has Mark 16:15–18 but no English Introit in the API. The pinned US entry
  `07-24n` is Sharbel Makhluf, not Solanus. No matching full Mass.
- **Pius X (2124):** 2028-09-03 and 2034-09-03 have John 21:15–17 with commemorations of Sundays XIII and XIV
  respectively. The engine prints those Sundays; a weekday `09-03` Mass would omit the Sunday commemorations.
- **September Seven Sorrows (2126):** 2030-09-15 has John 19:25–27 with Sunday XIV commemorated; the English API
  lacks the preface. The engine prints Sunday XIV. Neither another year's `09-15` nor the spring feast is this order.

## Days without a linked Mass

Of 5,479 dates, 5,424 link to a Mass with a readable Gospel or Passion. On the other **55 dates** (37 US, 18 Society),
the Ordo supplies the feast but the app has no Mass, Gospel or Collect. The table pairs the English calendar label
with the actual engine title, grouped only when both match. Dates are civil dates, not recurring exceptions.

| SSPX Ordo | Divinum Officium | Dates |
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

`content/src/build.ts` skips title comparison for `ecclesia` and accepts one shared non-common Latin word for other
sources. This list therefore records omissions, not proof that every remaining pair agrees. The generator writes Mass
files before dropping links; 15 of 1,308 distinct files have no calendar link. Do not restore a link just because a file exists.

## Checks for a human

1. **Hand adjustments, not verbatim engine output.** Compare `to1962` in `content/src/missal.ts` with the intended
   missal. Across linked dates it substitutes 412 prefaces on 398 dates. `de Adventu` becomes `de sanctissima Trinitate`
   57 times or `Communis` 298 times. `de S. Ioannis Baptistæ` (15), `in Dedicatione Ecclesiae` (27) and
   `de Sanctissimo Sacramento` (15) become `Communis`. The code tests whether the Latin title begins with `Dominica`,
   not the weekday. Compare 2026-11-29 and 2026-12-01. It also drops 5,090 untitled parts on 5,019 linked dates when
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
   catalogued pictures, `108`, `139` and `209` are unused. Check credits and reuse terms: `118`, `122`, `140` lack a
   holder, `222` lacks an artist, and `saint-agnes.jpg`, `saint-andrew.jpg`, `saint-immaculate.jpg`, `saint-nicholas.jpg`
   and `saint-lucy.jpg` lack both holder and caption. A file and matching dimensions do not establish attribution or rights.
6. **Irish.** Have an Irish reader compare the prayers and Rosary responses against the [scans](content/data/irish-sources.md),
   including accents, dotted consonants, abbreviations and response breaks. Missing Irish texts remain in English.
