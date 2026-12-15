import cues from './sung-rosary.json';
import gregorianCues from './gregorian-rosary.json';
import { GREGORIAN_ROSARY, SUNG_ROSARY } from './rosary-voices';

export { GREGORIAN_ROSARY, isPublicRosaryVoice, PUBLIC_ROSARY_FILES, PUBLIC_ROSARY_VOICES, SUNG_ROSARY } from './rosary-voices';

export const SUNG_CUES = cues;
export const GREGORIAN_CUES = gregorianCues;

/** The sung Rosaries anyone may share, in the order they are offered, each with its bead cues. */
export const PUBLIC_ROSARIES = [
	{ ...SUNG_ROSARY, cues: SUNG_CUES },
	{ ...GREGORIAN_ROSARY, cues: GREGORIAN_CUES }
];
