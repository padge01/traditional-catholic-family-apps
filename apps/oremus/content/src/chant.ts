import * as v from 'valibot';

export const ChantTrackSchema = v.object({
	id: v.string(),
	label: v.string(),
	subtitle: v.string(),
	/** Path relative to the app's asset root (e.g. `media/sounds/chant-set-advent.m4a`, or `audio/marian-chant.mp3` at home). */
	file: v.string(),
	/** Liturgical season keys (SSPX Ordo `season`) where this chant is especially fitting. */
	seasons: v.optional(v.array(v.string())),
	/** Whose recording it is, for the credit shown beside it (see CHANT_CREDITS). */
	source: v.optional(v.picklist(['verbum-gloriae', 'schola-gregoriana', 'unknown']))
});

export const ChantCatalogSchema = v.object({
	tracks: v.array(ChantTrackSchema)
});

export type ChantTrack = v.InferOutput<typeof ChantTrackSchema>;
export type ChantCatalog = v.InferOutput<typeof ChantCatalogSchema>;

/** The credit each source asks for, shown wherever its recordings are offered. */
export const CHANT_CREDITS = {
	'verbum-gloriae': 'Verbum Gloriae · verbumgloriae.es · joined into sets for Oremus · copyleft, share alike · verbumgloriae.es/licencia-copyleft',
	'schola-gregoriana': 'Schola Gregoriana, Pallottine Seminary · Fr Dariusz Smolarek · Wikimedia Commons · AAC conversion · CC BY-SA 3.0 · creativecommons.org/licenses/by-sa/3.0/',
	unknown: 'Palestrina and Victoria: performers and source unknown, the recordings came without credits'
} as const;

/** Sets of chant long enough to pray by, joined from Verbum Gloriae's recordings (see chant-sets.mjs). */
const SETS: [slug: string, subtitle: string, seasons?: string[]][] = [
	['our-lady', 'Salve Regina · Ave Maria · Sub tuum præsidium · Ave maris stella · Inviolata · O gloriosa Virginum · Memorare'],
	['blessed-sacrament', 'Adoro te devote · O salutaris Hostia · Tantum ergo · Panis angelicus · O sacrum convivium · Ubi caritas'],
	['advent', 'Rorate cæli · Creator alme siderum · Veni, veni Emmanuel · En clara vox · Alma Redemptoris Mater', ['adventus']],
	['o-antiphons', 'The seven great antiphons of 17 to 23 December, each sung with the Magnificat', ['adventus']],
	['christmas', 'Puer natus in Bethlehem · Adeste fideles · Jesu Redemptor omnium · Ecce nomen Domini · Alma Redemptoris Mater', ['nativitatis', 'epiphaniae']],
	['lent', 'Attende Domine · Parce Domine · Audi benigne Conditor · Stabat Mater · Vexilla Regis · Ave Regina cælorum', ['septuagesimae', 'quadragesimae', 'passionis']],
	['easter', 'Regina cæli · Victimæ paschali laudes · O filii et filiæ · Concordi lætitia · Ad regias Agni dapes', ['paschatis', 'ascensionis']],
	['holy-ghost', 'Veni Creator Spiritus · Veni Sancte Spiritus · Confirma hoc Deus', ['pentecostes']],
	['praise', 'Te Deum · Christus vincit · The Divine Praises · Jesu dulcis memoria · Da pacem Domine · Anima Christi']
];
const SET_LABELS: Record<string, string> = {
	'our-lady': 'Our Lady',
	'blessed-sacrament': 'The Blessed Sacrament',
	advent: 'Advent',
	'o-antiphons': 'The O Antiphons',
	christmas: 'Christmas',
	lent: 'Lent and Passiontide',
	easter: 'Easter',
	'holy-ghost': 'The Holy Ghost',
	praise: 'Praise and Thanksgiving'
};

export const PUBLIC_CHANT = v.parse(ChantCatalogSchema, {
	tracks: [
		...SETS.map(([slug, subtitle, seasons]) => ({
			id: `chant-set-${slug}`,
			label: SET_LABELS[slug],
			subtitle,
			file: `media/sounds/chant-set-${slug}.m4a`,
			...(seasons ? { seasons } : {}),
			source: 'verbum-gloriae'
		})),
		{
			id: 'chant-palestrina-salve',
			label: 'Palestrina · Salve Regina',
			subtitle: 'Salve Regina a 12 voices (sacred polyphony)',
			file: 'media/sounds/chant-palestrina-salve.m4a',
			source: 'unknown'
		},
		{
			id: 'chant-victoria-alma',
			label: 'Victoria · Alma Redemptoris',
			subtitle: 'Advent & Christmas Marian antiphon (8 voices)',
			file: 'media/sounds/chant-victoria-alma.m4a',
			seasons: ['adventus', 'nativitatis', 'epiphaniae'],
			source: 'unknown'
		},
		...[
			['Ave Maria', 'ave-maria'],
			['Pater Noster', 'pater-noster'],
			['Antiphona et Magnificat', 'antiphona-et-magnificat'],
			['Deus in adjutorium meum intende', 'deus-in-adjutorium-meum-intende'],
			['Kyrie eleison', 'kyrie-eleison'],
			['Oratio de S. V. Pallotti', 'oratio-de-s-v-pallotti']
		].map(([label, slug]) => ({
			id: `chant-${slug}`,
			label,
			subtitle: 'Schola Gregoriana · Ołtarzew',
			file: `media/sounds/chant-${slug}.m4a`,
			source: 'schola-gregoriana'
		}))
	]
});

/** Everything on offer: a home's own recordings first, then the recordings anyone may share. */
export function chantCatalog(local: ChantTrack[]): ChantCatalog {
	return local.length ? { tracks: [...local, ...PUBLIC_CHANT.tracks] } : PUBLIC_CHANT;
}

/** The same recordings with the season's own first, each group keeping its order. */
export function inSeasonFirst(tracks: ChantTrack[], season: string | null | undefined): ChantTrack[] {
	return [...tracks.filter((track) => isSeasonalChant(track, season)), ...tracks.filter((track) => !isSeasonalChant(track, season))];
}

/** A home's own recordings, found by file name in its private folder; never in the repository or a public build. */
export const CHANT_TRACKS: readonly ChantTrack[] = [
	{
		id: 'marian-chant',
		label: 'Marian Chant',
		subtitle: 'Salve Regina · Ave Maria · Sub Tuum · Alma Redemptoris (Benedictine Monks)',
		file: 'audio/marian-chant.mp3'
	},
	{
		id: 'eucharistic-chant',
		label: 'Eucharistic Hymns',
		subtitle: 'Adoro Te Devote · Ave Verum · Tantum Ergo (Gregorian chant)',
		file: 'audio/eucharistic-chant.mp3'
	},
	{
		id: 'stabat-mater',
		label: 'Stabat Mater',
		subtitle: 'Lenten & Sorrowful Mysteries Gregorian chant',
		file: 'audio/stabat-mater.mp3',
		seasons: ['septuagesimae', 'quadragesimae', 'passionis']
	},
	{
		id: 'regina-coeli',
		label: 'Regina Coeli',
		subtitle: 'Eastertide Marian chant & Veni Creator',
		file: 'audio/regina-coeli.mp3',
		seasons: ['paschatis', 'ascensionis', 'pentecostes']
	}
];

/** True when a chant track is marked for the open day's liturgical season. */
export function isSeasonalChant(track: ChantTrack, season: string | null | undefined): boolean {
	if (!season || !track.seasons?.length) return false;
	return track.seasons.includes(season);
}

/** Filters the known chant tracks down to those whose filenames are present on disk. */
export function availableChantTracks(existingFilenames: Iterable<string>): ChantTrack[] {
	const available = new Set(existingFilenames);
	return CHANT_TRACKS.filter((track) => {
		const name = track.file.split('/').pop();
		return Boolean(name && available.has(name));
	});
}
