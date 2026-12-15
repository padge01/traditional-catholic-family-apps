import * as v from 'valibot';

export const ChantTrackSchema = v.object({
	id: v.string(),
	label: v.string(),
	subtitle: v.string(),
	/** Path relative to the app's asset root (e.g. `audio/marian-chant.mp3`). */
	file: v.string(),
	/** Liturgical season keys (SSPX Ordo `season`) where this chant is especially fitting. */
	seasons: v.optional(v.array(v.string()))
});

export const ChantCatalogSchema = v.object({
	tracks: v.array(ChantTrackSchema)
});

export type ChantTrack = v.InferOutput<typeof ChantTrackSchema>;
export type ChantCatalog = v.InferOutput<typeof ChantCatalogSchema>;

export const PUBLIC_CHANT = v.parse(ChantCatalogSchema, {
	tracks: [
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
		file: `media/sounds/chant-${slug}.mp3`
	}))
});

export function chantCatalog(local: ChantTrack[]): ChantCatalog {
	return local.length ? { tracks: local } : PUBLIC_CHANT;
}

export const CHANT_TRACKS: readonly ChantTrack[] = [
	{
		id: 'marian-chant',
		label: 'Marian Chant',
		subtitle: 'Salve Regina · Ave Maria · Sub Tuum · Alma Redemptoris (Benedictine Monks)',
		file: 'audio/marian-chant.mp3'
	},
	{
		id: 'palestrina-salve',
		label: 'Palestrina · Salve Regina',
		subtitle: 'Salve Regina a 12 voices (sacred polyphony)',
		file: 'audio/palestrina-salve.mp3'
	},
	{
		id: 'victoria-alma',
		label: 'Victoria · Alma Redemptoris',
		subtitle: 'Advent & Christmas Marian antiphon (8 voices)',
		file: 'audio/victoria-alma.mp3',
		seasons: ['adventus', 'nativitatis', 'epiphaniae']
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
