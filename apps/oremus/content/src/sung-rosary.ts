import cues from './sung-rosary.json';

export const SUNG_ROSARY = {
	id: 'verbum-gloriae',
	label: 'Verbum Gloriae',
	detail: 'Gregorian · Latin',
	lang: 'la' as const,
	files: {
		joyful: 'media/sounds/rosary-joyful.mp3',
		sorrowful: 'media/sounds/rosary-sorrowful.mp3',
		glorious: 'media/sounds/rosary-glorious.mp3'
	}
};

export const SUNG_CUES = cues;
