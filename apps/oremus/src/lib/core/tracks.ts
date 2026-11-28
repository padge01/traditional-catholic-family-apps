export interface AudioTrack {
	id: string;
	label: string;
	subtitle: string;
	file: string;
	seasonHint?: string;
}

export const AUDIO_TRACKS: AudioTrack[] = [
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
		seasonHint: 'advent'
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
		seasonHint: 'lent'
	},
	{
		id: 'regina-coeli',
		label: 'Regina Coeli',
		subtitle: 'Eastertide Marian chant & Veni Creator',
		file: 'audio/regina-coeli.mp3',
		seasonHint: 'easter'
	}
];
