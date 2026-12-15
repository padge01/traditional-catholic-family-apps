# Oremus recordings

The audio is not licensed under the app's code licence. Keep the embedded credits, source links and licence notices
with the recordings. The public web and TV builds check all twenty-two recordings against `content/src/check-chant.mjs`.

Every recording is AAC in an MP4 file (`.m4a`, served as `audio/mp4`), encoded as HE-AAC with FFmpeg's AudioToolbox
encoder (`aac_at`, so macOS). The settings are in `content/src/aac.mjs`: 40 kb/s mono for the Verbum Gloriae recordings,
which are mono at the source; 64 kb/s stereo for the Schola Gregoriana, the bells, Palestrina and Victoria; and 48 kb/s
stereo for the Gregorian Rosary.

## Sung Rosary

Verbum Gloriae, *Sanctum Rosarium* (2024): [Joyful](https://www.verbumgloriae.es/cantos/santo-rosario/misterios-gozosos/),
[Sorrowful](https://www.verbumgloriae.es/cantos/santo-rosario/misterios-dolorosos/) and
[Glorious](https://www.verbumgloriae.es/cantos/santo-rosario/misterios-gloriosos/). The original recordings,
the Oremus AAC arrangements and their `sung-rosary.json` cue data are distributed under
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
run `node content/src/sung-rosary-build.mjs /path/to/originals` with FFmpeg. It joins mono
48 kHz samples, measures prayer starts before encoding and places the closing response at the pause
100 seconds into the Salve Regina. Recheck this boundary and all cues before accepting changed source files or hashes.

## Chant sets

Nine sets of Gregorian chant from [Verbum Gloriae's repertoire](https://www.verbumgloriae.es/cantos/repertorio/),
each joined from separate recordings with a three-second pause between them so that one choice lasts a Rosary. The
original recordings and these Oremus sets are distributed under
[Verbum Gloriae's copyleft licence](https://www.verbumgloriae.es/licencia-copyleft/). It permits copying,
redistribution and adaptations, including commercial use, and asks no credit. Distribute adaptations under that
same licence. Nothing in the singing was changed.

- **Our Lady** (16 minutes): [Salve Regina](https://www.verbumgloriae.es/project/salve-regina-solemne/), [Ave Maria](https://www.verbumgloriae.es/project/ave-maria-antiphona/), [Sub tuum præsidium](https://www.verbumgloriae.es/project/sub-tuum-praesidium/), [Ave maris stella](https://www.verbumgloriae.es/project/ave-maris-stella/), [Inviolata](https://www.verbumgloriae.es/project/inviolata/), [O gloriosa Virginum](https://www.verbumgloriae.es/project/o-gloriosa-virginum/), [Memorare](https://www.verbumgloriae.es/project/memorare-1/).
- **The Blessed Sacrament** (17 minutes): [Adoro te devote](https://www.verbumgloriae.es/project/adoro-te-devote/), [O salutaris Hostia](https://www.verbumgloriae.es/project/o-salutaris-hostia-i/), [Tantum ergo](https://www.verbumgloriae.es/project/tantum-ergo-i/), [Panis angelicus](https://www.verbumgloriae.es/project/panis-angelicus-1/), [O sacrum convivium](https://www.verbumgloriae.es/project/o-sacrum-convivium/), [Ubi caritas](https://www.verbumgloriae.es/project/ubi-caritas/), [Ecce panis Angelorum](https://www.verbumgloriae.es/project/ecce-panis-angelorum/), [Adoremus in æternum](https://www.verbumgloriae.es/project/adoremus-in-aeternum-1/).
- **Advent** (17 minutes): [Rorate cæli](https://www.verbumgloriae.es/project/rorate-caeli/), [Creator alme siderum](https://www.verbumgloriae.es/project/creator-alme-siderum/), [Veni veni Emmanuel](https://www.verbumgloriae.es/project/veni-veni-emmanuel/), [En clara vox](https://www.verbumgloriae.es/project/en-clara-vox/), [Alma Redemptoris Mater](https://www.verbumgloriae.es/project/alma-redemptoris-mater-solemne/).
- **The O Antiphons** (29 minutes): [O Sapientia and Magnificat](https://www.verbumgloriae.es/project/o-sapientia-et-magnificat/), [O Adonai and Magnificat](https://www.verbumgloriae.es/project/o-adonai-et-magnificat/), [O Radix Jesse and Magnificat](https://www.verbumgloriae.es/project/o-radix-jesse-et-magnificat/), [O Clavis David and Magnificat](https://www.verbumgloriae.es/project/o-clavis-david-et-magnificat/), [O Oriens and Magnificat](https://www.verbumgloriae.es/project/o-oriens-et-magnificat/), [O Rex gentium and Magnificat](https://www.verbumgloriae.es/project/o-rex-gentium-et-magnificat/), [O Emmanuel and Magnificat](https://www.verbumgloriae.es/project/o-emmanuel-et-magnificat/).
- **Christmas** (23 minutes): [Puer natus in Bethlehem](https://www.verbumgloriae.es/project/puer-natus-in-bethlehem/), [Adeste fideles](https://www.verbumgloriae.es/project/adeste-fideles/), [Jesu Redemptor omnium](https://www.verbumgloriae.es/project/jesu-redemptor-omnium/), [Ecce nomen Domini](https://www.verbumgloriae.es/project/ecce-nomen-domini/), [Sancta et immaculata](https://www.verbumgloriae.es/project/sancta-et-immaculata/), [Alma Redemptoris Mater](https://www.verbumgloriae.es/project/alma-redemptoris-mater-simple/).
- **Lent and Passiontide** (21 minutes): [Attende Domine](https://www.verbumgloriae.es/project/attende-domine/), [Parce Domine](https://www.verbumgloriae.es/project/parce-domine/), [Audi benigne Conditor](https://www.verbumgloriae.es/project/audi-benigne-conditor/), [Stabat Mater](https://www.verbumgloriae.es/project/stabat-mater/), [Vexilla Regis prodeunt](https://www.verbumgloriae.es/project/vexilla-regis-prodeunt/), [Ave Regina cælorum](https://www.verbumgloriae.es/project/ave-regina-caelorum-solemne/).
- **Easter** (20 minutes): [Regina cæli](https://www.verbumgloriae.es/project/regina-caeli-solemne/), [Victimæ paschali laudes](https://www.verbumgloriae.es/project/victimae-paschali-laudes/), [O filii et filiæ](https://www.verbumgloriae.es/project/o-filii-et-filiae/), [Concordi lætitia](https://www.verbumgloriae.es/project/concordi-laetitia/), [Ad regias Agni dapes](https://www.verbumgloriae.es/project/ad-regias-agni-dapes/), [Exsultemus et lætemur](https://www.verbumgloriae.es/project/exsultemus-et-laetemur/).
- **The Holy Ghost** (10 minutes): [Veni Creator Spiritus](https://www.verbumgloriae.es/project/veni-creator-spiritus/), [Veni Sancte Spiritus](https://www.verbumgloriae.es/project/veni-sancte-spiritus/), [Confirma hoc Deus](https://www.verbumgloriae.es/project/confirma-hoc-deus/), [Veni Sancte Spiritus reple](https://www.verbumgloriae.es/project/veni-sancte-spiritus-reple/).
- **Praise and Thanksgiving** (18 minutes): [Te Deum](https://www.verbumgloriae.es/project/te-deum-solemne/), [Christus vincit](https://www.verbumgloriae.es/project/christus-vincit-simple/), [Laudes Divinæ](https://www.verbumgloriae.es/project/laudes-divinae/), [Jesu dulcis memoria](https://www.verbumgloriae.es/project/jesu-dulcis-memoria/), [Da pacem Domine](https://www.verbumgloriae.es/project/da-pacem-domine/), [Anima Christi](https://www.verbumgloriae.es/project/anima-christi-i/).

To reproduce, save these 55 files in one directory, keeping the original basenames. Relative to
`https://www.verbumgloriae.es/wp-content/uploads/`:

- `2021/02/Alma-Redemptoris-Mater-simple.ogg`
- `2021/02/Ave-Regina-caelorum-solemne.ogg`
- `2021/02/Ecce-nomen-Domini.ogg`
- `2021/02/Laudes-Divinae.ogg`
- `2021/02/Salve-Regina-solemne.ogg`
- `2021/02/Sub-tuum-praesidium.ogg`
- `2021/03/Alma-Redemptoris-Mater-solemne.ogg`
- `2021/03/Regina-caeli-solemne.ogg`
- `2021/04/O-filii-et-filiae.ogg`
- `2021/05/Ad-Regias-Agni-dapes.ogg`
- `2021/05/Ave-Maria-antiphona.ogg`
- `2021/05/Exsultemus-et-laetemur.ogg`
- `2021/05/Veni-Creator-Spiritus.ogg`
- `2021/06/Adoro-te-devote.ogg`
- `2021/07/O-salutaris-Hostia-I.ogg`
- `2021/07/Tantum-ergo-I.ogg`
- `2021/10/Christus-vincit-simple.ogg`
- `2021/11/Ave-maris-stella.ogg`
- `2021/11/Rorate-caeli.ogg`
- `2021/11/Stabat-Mater.ogg`
- `2021/12/Adeste-fideles.ogg`
- `2021/12/Creator-alme-siderum.ogg`
- `2021/12/En-clara-vox.ogg`
- `2021/12/Puer-natus-in-Bethlehem.ogg`
- `2021/12/Veni-veni-Emmanuel.ogg`
- `2022/01/Anima-Christi-I.ogg`
- `2022/01/Veni-sancte-spiritus-reple.ogg`
- `2022/02/O-gloriosa-Virginum.ogg`
- `2022/02/Te-Deum-solemne.ogg`
- `2022/03/Attende-Domine-1.ogg`
- `2022/03/Audi-benigne-Conditor-1.ogg`
- `2022/03/Parce-Domine.ogg`
- `2022/04/Concordi-laetitia.ogg`
- `2022/04/Vexilla-Regis-prodeunt.ogg`
- `2022/04/Victimae-paschali-laudes.ogg`
- `2022/06/Veni-Sancte-Spiritus.mp3`
- `2022/07/Panis-angelicus-I.ogg`
- `2022/08/Sancta-et-immaculata.ogg`
- `2022/10/O-Adonai-Magnificat.ogg`
- `2022/10/O-Clavis-David-Magnificat.ogg`
- `2022/10/O-Radix-Jesse-Magnificat.ogg`
- `2022/10/O-Sapientia-Magnificat.ogg`
- `2022/11/O-Emmanuel-Magnificat.ogg`
- `2022/11/O-Oriens-Magnificat.ogg`
- `2022/11/O-Rex-gentium-Magnificat.ogg`
- `2022/12/Jesu-Redemptor-omnium.ogg`
- `2023/01/Jesu-dulcis-memoria.ogg`
- `2023/08/Memorare-1.ogg`
- `2025/08/Adoremus-in-aeternum-1.ogg`
- `2025/08/Ubi-caritas.ogg`
- `2025/09/Confirma-hoc-Deus.ogg`
- `2025/09/Da-pacem-Domine.ogg`
- `2025/10/O-sacrum-convivium.ogg`
- `2025/11/Ecce-panis-Angelorum.ogg`
- `2025/11/Inviolata.ogg`

From `apps/oremus`, run `node content/src/chant-sets-build.mjs /path/to/originals` with FFmpeg. It
joins mono 48 kHz samples in the order given in `content/src/chant-sets.mjs`, encodes them and writes each
piece's starting time to `content/src/chant-sets.json`. Put the new hashes in `content/src/check-chant.mjs`.

## Gregorian chant

[Vespers in honour of St Vincent Pallotti](https://commons.wikimedia.org/wiki/Vesperae_de_Confessore_non_Pontifice),
Schola Gregoriana of the Pallottine Seminary in Ołtarzew, Poland, directed by Fr Dariusz Smolarek. The six tracks
were converted from Ogg to AAC without changing the performances. Distributed under
[CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/). Original recordings and permissions:

- [Ave Maria](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Ave_Maria.ogg)
- [Pater Noster](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Pater_Noster.ogg)
- [Antiphona et Magnificat](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Antiphona_et_Magnificat.ogg)
- [Deus in adjutorium meum intende](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Deus_in_adjutorium_meum_intende.ogg)
- [Kyrie eleison](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Kyrie_eleison.ogg)
- [Oratio de S. V. Pallotti](https://commons.wikimedia.org/wiki/File:Schola_Gregoriana-Oratio_de_S._V._Pallotti.ogg)

## Angelus bells

[St Mary in Lyskirchen, Cologne](https://commons.wikimedia.org/wiki/File:Angelusl%C3%A4uten_Beispiel.ogg),
recorded by Andreasdz., converted to AAC under [CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/).

## Source unknown

Three recordings came without tags or credits, so their performers, source and licence are unknown:

- **Gregorian Rosary**, sung by a monastic choir in Latin: one 92-minute recording used for all three sets. Its cue
  data, `content/src/gregorian-rosary.json`, was timed for Oremus.
- **Palestrina, Salve Regina** for twelve voices.
- **Victoria, Alma Redemptoris Mater** for eight voices.

They were converted to AAC without changing the performances. If you know where they come from, please say so, so
they can be credited properly.

To reproduce, put these three copies, named `palestrina-salve.mp3`, `victoria-alma.mp3` and `rosary-gregorian.mp3`,
in one directory with the Schola Gregoriana and bells Ogg files under their Commons names (such as
`Schola_Gregoriana-Ave_Maria.ogg` and `Angelusläuten_Beispiel.ogg`). From `apps/oremus`, run
`node content/src/recordings-build.mjs /path/to/originals` with FFmpeg, then put the new hashes in
`content/src/check-chant.mjs`.
