/**
 * The sung Rosaries anyone may share, without their cues, so the Node scripts (the home server's audio linker, TV
 * staging) can read them; `sung-rosary.ts` adds the cues.
 */

/** Verbum Gloriae's sung prayers, arranged into the three sets by sung-rosary-build.mjs. */
export const SUNG_ROSARY = {
	id: 'verbum-gloriae',
	label: 'Verbum Gloriae',
	detail: 'Gregorian · Latin',
	lang: 'la' as const,
	files: {
		joyful: 'media/sounds/rosary-joyful.m4a',
		sorrowful: 'media/sounds/rosary-sorrowful.m4a',
		glorious: 'media/sounds/rosary-glorious.m4a'
	}
};

/** A Rosary sung by a monastic choir without the mysteries announced: one recording serves all three sets. */
export const GREGORIAN_ROSARY = {
	id: 'gregorian',
	label: 'Gregorian Chant',
	detail: 'Latin · Monastic Choir',
	lang: 'la' as const,
	files: {
		joyful: 'media/sounds/rosary-gregorian.m4a',
		sorrowful: 'media/sounds/rosary-gregorian.m4a',
		glorious: 'media/sounds/rosary-gregorian.m4a'
	}
};

/** In the order they are offered, after a home's own. */
export const PUBLIC_ROSARY_VOICES = [SUNG_ROSARY, GREGORIAN_ROSARY];

/** Every public Rosary recording, once each. */
export const PUBLIC_ROSARY_FILES = [...new Set(PUBLIC_ROSARY_VOICES.flatMap((voice) => Object.values(voice.files)))];

/** True when a home's own Rosary voice would repeat one anyone may share; the public one is offered instead. */
export const isPublicRosaryVoice = (id: string) => PUBLIC_ROSARY_VOICES.some((voice) => voice.id === id);
