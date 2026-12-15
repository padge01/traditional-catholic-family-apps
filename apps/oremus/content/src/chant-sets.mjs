/**
 * The sets of chant Oremus offers while a family prays: Verbum Gloriae's separate recordings, joined in order by
 * chant-sets-build.mjs. `file` is the original's path under https://www.verbumgloriae.es/wp-content/uploads/, and
 * `page` its page on the site. Distributed under Verbum Gloriae's copyleft licence (see data/recordings.md).
 */
export const CHANT_SETS = [
	{
		id: 'chant-set-our-lady',
		label: 'Our Lady',
		pieces: [
			{ title: 'Salve Regina', page: 'salve-regina-solemne', file: '2021/02/Salve-Regina-solemne.ogg' },
			{ title: 'Ave Maria', page: 'ave-maria-antiphona', file: '2021/05/Ave-Maria-antiphona.ogg' },
			{ title: 'Sub tuum præsidium', page: 'sub-tuum-praesidium', file: '2021/02/Sub-tuum-praesidium.ogg' },
			{ title: 'Ave maris stella', page: 'ave-maris-stella', file: '2021/11/Ave-maris-stella.ogg' },
			{ title: 'Inviolata', page: 'inviolata', file: '2025/11/Inviolata.ogg' },
			{ title: 'O gloriosa Virginum', page: 'o-gloriosa-virginum', file: '2022/02/O-gloriosa-Virginum.ogg' },
			{ title: 'Memorare', page: 'memorare-1', file: '2023/08/Memorare-1.ogg' }
		]
	},
	{
		id: 'chant-set-blessed-sacrament',
		label: 'The Blessed Sacrament',
		pieces: [
			{ title: 'Adoro te devote', page: 'adoro-te-devote', file: '2021/06/Adoro-te-devote.ogg' },
			{ title: 'O salutaris Hostia', page: 'o-salutaris-hostia-i', file: '2021/07/O-salutaris-Hostia-I.ogg' },
			{ title: 'Tantum ergo', page: 'tantum-ergo-i', file: '2021/07/Tantum-ergo-I.ogg' },
			{ title: 'Panis angelicus', page: 'panis-angelicus-1', file: '2022/07/Panis-angelicus-I.ogg' },
			{ title: 'O sacrum convivium', page: 'o-sacrum-convivium', file: '2025/10/O-sacrum-convivium.ogg' },
			{ title: 'Ubi caritas', page: 'ubi-caritas', file: '2025/08/Ubi-caritas.ogg' },
			{ title: 'Ecce panis Angelorum', page: 'ecce-panis-angelorum', file: '2025/11/Ecce-panis-Angelorum.ogg' },
			{ title: 'Adoremus in æternum', page: 'adoremus-in-aeternum-1', file: '2025/08/Adoremus-in-aeternum-1.ogg' }
		]
	},
	{
		id: 'chant-set-advent',
		label: 'Advent',
		pieces: [
			{ title: 'Rorate cæli', page: 'rorate-caeli', file: '2021/11/Rorate-caeli.ogg' },
			{ title: 'Creator alme siderum', page: 'creator-alme-siderum', file: '2021/12/Creator-alme-siderum.ogg' },
			{ title: 'Veni veni Emmanuel', page: 'veni-veni-emmanuel', file: '2021/12/Veni-veni-Emmanuel.ogg' },
			{ title: 'En clara vox', page: 'en-clara-vox', file: '2021/12/En-clara-vox.ogg' },
			{ title: 'Alma Redemptoris Mater', page: 'alma-redemptoris-mater-solemne', file: '2021/03/Alma-Redemptoris-Mater-solemne.ogg' }
		]
	},
	{
		id: 'chant-set-o-antiphons',
		label: 'The O Antiphons',
		pieces: [
			{ title: 'O Sapientia and Magnificat', page: 'o-sapientia-et-magnificat', file: '2022/10/O-Sapientia-Magnificat.ogg' },
			{ title: 'O Adonai and Magnificat', page: 'o-adonai-et-magnificat', file: '2022/10/O-Adonai-Magnificat.ogg' },
			{ title: 'O Radix Jesse and Magnificat', page: 'o-radix-jesse-et-magnificat', file: '2022/10/O-Radix-Jesse-Magnificat.ogg' },
			{ title: 'O Clavis David and Magnificat', page: 'o-clavis-david-et-magnificat', file: '2022/10/O-Clavis-David-Magnificat.ogg' },
			{ title: 'O Oriens and Magnificat', page: 'o-oriens-et-magnificat', file: '2022/11/O-Oriens-Magnificat.ogg' },
			{ title: 'O Rex gentium and Magnificat', page: 'o-rex-gentium-et-magnificat', file: '2022/11/O-Rex-gentium-Magnificat.ogg' },
			{ title: 'O Emmanuel and Magnificat', page: 'o-emmanuel-et-magnificat', file: '2022/11/O-Emmanuel-Magnificat.ogg' }
		]
	},
	{
		id: 'chant-set-christmas',
		label: 'Christmas',
		pieces: [
			{ title: 'Puer natus in Bethlehem', page: 'puer-natus-in-bethlehem', file: '2021/12/Puer-natus-in-Bethlehem.ogg' },
			{ title: 'Adeste fideles', page: 'adeste-fideles', file: '2021/12/Adeste-fideles.ogg' },
			{ title: 'Jesu Redemptor omnium', page: 'jesu-redemptor-omnium', file: '2022/12/Jesu-Redemptor-omnium.ogg' },
			{ title: 'Ecce nomen Domini', page: 'ecce-nomen-domini', file: '2021/02/Ecce-nomen-Domini.ogg' },
			{ title: 'Sancta et immaculata', page: 'sancta-et-immaculata', file: '2022/08/Sancta-et-immaculata.ogg' },
			{ title: 'Alma Redemptoris Mater', page: 'alma-redemptoris-mater-simple', file: '2021/02/Alma-Redemptoris-Mater-simple.ogg' }
		]
	},
	{
		id: 'chant-set-lent',
		label: 'Lent and Passiontide',
		pieces: [
			{ title: 'Attende Domine', page: 'attende-domine', file: '2022/03/Attende-Domine-1.ogg' },
			{ title: 'Parce Domine', page: 'parce-domine', file: '2022/03/Parce-Domine.ogg' },
			{ title: 'Audi benigne Conditor', page: 'audi-benigne-conditor', file: '2022/03/Audi-benigne-Conditor-1.ogg' },
			{ title: 'Stabat Mater', page: 'stabat-mater', file: '2021/11/Stabat-Mater.ogg' },
			{ title: 'Vexilla Regis prodeunt', page: 'vexilla-regis-prodeunt', file: '2022/04/Vexilla-Regis-prodeunt.ogg' },
			{ title: 'Ave Regina cælorum', page: 'ave-regina-caelorum-solemne', file: '2021/02/Ave-Regina-caelorum-solemne.ogg' }
		]
	},
	{
		id: 'chant-set-easter',
		label: 'Easter',
		pieces: [
			{ title: 'Regina cæli', page: 'regina-caeli-solemne', file: '2021/03/Regina-caeli-solemne.ogg' },
			{ title: 'Victimæ paschali laudes', page: 'victimae-paschali-laudes', file: '2022/04/Victimae-paschali-laudes.ogg' },
			{ title: 'O filii et filiæ', page: 'o-filii-et-filiae', file: '2021/04/O-filii-et-filiae.ogg' },
			{ title: 'Concordi lætitia', page: 'concordi-laetitia', file: '2022/04/Concordi-laetitia.ogg' },
			{ title: 'Ad regias Agni dapes', page: 'ad-regias-agni-dapes', file: '2021/05/Ad-Regias-Agni-dapes.ogg' },
			{ title: 'Exsultemus et lætemur', page: 'exsultemus-et-laetemur', file: '2021/05/Exsultemus-et-laetemur.ogg' }
		]
	},
	{
		id: 'chant-set-holy-ghost',
		label: 'The Holy Ghost',
		pieces: [
			{ title: 'Veni Creator Spiritus', page: 'veni-creator-spiritus', file: '2021/05/Veni-Creator-Spiritus.ogg' },
			{ title: 'Veni Sancte Spiritus', page: 'veni-sancte-spiritus', file: '2022/06/Veni-Sancte-Spiritus.mp3' },
			{ title: 'Confirma hoc Deus', page: 'confirma-hoc-deus', file: '2025/09/Confirma-hoc-Deus.ogg' },
			{ title: 'Veni Sancte Spiritus reple', page: 'veni-sancte-spiritus-reple', file: '2022/01/Veni-sancte-spiritus-reple.ogg' }
		]
	},
	{
		id: 'chant-set-praise',
		label: 'Praise and Thanksgiving',
		pieces: [
			{ title: 'Te Deum', page: 'te-deum-solemne', file: '2022/02/Te-Deum-solemne.ogg' },
			{ title: 'Christus vincit', page: 'christus-vincit-simple', file: '2021/10/Christus-vincit-simple.ogg' },
			{ title: 'Laudes Divinæ', page: 'laudes-divinae', file: '2021/02/Laudes-Divinae.ogg' },
			{ title: 'Jesu dulcis memoria', page: 'jesu-dulcis-memoria', file: '2023/01/Jesu-dulcis-memoria.ogg' },
			{ title: 'Da pacem Domine', page: 'da-pacem-domine', file: '2025/09/Da-pacem-Domine.ogg' },
			{ title: 'Anima Christi', page: 'anima-christi-i', file: '2022/01/Anima-Christi-I.ogg' }
		]
	}
];
