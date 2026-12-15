# Oremus recordings

The audio is not licensed under the app's code licence. Keep the embedded credits, source links and licence notices
with the recordings. The public web and TV builds check all ten MP3s against `content/src/check-chant.mjs`.

## Sung Rosary

Verbum Gloriae, *Sanctum Rosarium* (2024): [Joyful](https://www.verbumgloriae.es/cantos/santo-rosario/misterios-gozosos/),
[Sorrowful](https://www.verbumgloriae.es/cantos/santo-rosario/misterios-dolorosos/) and
[Glorious](https://www.verbumgloriae.es/cantos/santo-rosario/misterios-gloriosos/). The original recordings,
the Oremus MP3 arrangements and their `sung-rosary.json` cue data are distributed under
[Verbum Gloriae's copyleft licence](https://www.verbumgloriae.es/licencia-copyleft/). It permits copying,
redistribution and adaptations, including commercial use. Distribute adaptations under that same licence.

These are arrangements of individual sung prayers, not the publisher's complete services. Each includes a sign
of the cross, Creed, opening prayers, five announced decades, Salve Regina with concluding prayers and a final
sign of the cross. The audio follows the prayer or bead, not every printed word. In particular, the ejaculations
include a further invocation to Mary. Additional devotions after the Rosary are not sung.

To reproduce, save these 22 Ogg files in one directory, keeping the original basenames. Relative to
`https://www.verbumgloriae.es/wp-content/uploads/2024/`:

- `02/Credo-in-Deum.ogg`, `02/Pater-noster.ogg`
- `03/Ave-Maria.ogg`, `03/Gloria-Patri.ogg`
- `09/Jaculatorias.ogg`, `09/Anuncio-del-{ordinal}-misterio-gozoso.ogg`
- `11/Anuncio-del-{ordinal}-misterio-doloroso.ogg`, `11/Anuncio-del-{ordinal}-misterio-glorioso.ogg`
- `12/In-nomine-Patris.ogg`, `12/Salve-Regina-del-Rosario.ogg`

For each set use `primer`, `segundo`, `tercer`, `cuarto` and `quinto` in place of `{ordinal}`. From `apps/oremus`,
run `node content/src/sung-rosary-build.mjs /path/to/originals` with FFmpeg and libmp3lame. It joins mono
48 kHz samples, measures prayer starts before encoding at 80 kb/s and places the closing response at the pause
100 seconds into the Salve Regina. Recheck this boundary and all cues before accepting changed source files or hashes.

## Gregorian chant

[Vespers in honour of St Vincent Pallotti](https://commons.wikimedia.org/wiki/Vesperae_de_Confessore_non_Pontifice),
Schola Gregoriana of the Pallottine Seminary in Ołtarzew, Poland, directed by Fr Dariusz Smolarek. The six tracks
were converted from Ogg to MP3 (FFmpeg, libmp3lame quality 3) without changing the performances. Distributed under
[CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/). Original recordings and permissions:

- [Ave Maria](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Ave_Maria.ogg)
- [Pater Noster](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Pater_Noster.ogg)
- [Antiphona et Magnificat](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Antiphona_et_Magnificat.ogg)
- [Deus in adjutorium meum intende](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Deus_in_adjutorium_meum_intende.ogg)
- [Kyrie eleison](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Kyrie_eleison.ogg)
- [Oratio de S. V. Pallotti](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Oratio_de_S._V._Pallotti.ogg)

## Angelus bells

[St Mary in Lyskirchen, Cologne](https://commons.wikimedia.org/wiki/File:Angelusl%C3%A4uten_Beispiel.ogg),
recorded by Andreasdz., converted to MP3 under [CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/).
