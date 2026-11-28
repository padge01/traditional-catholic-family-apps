import type { VoiceCues } from '#lib/core/rosaryCues.js';

/** The cue files in git, one per voice; each is fetched only when its voice is chosen. */
const FILES = import.meta.glob<{ default: VoiceCues }>('./core/data/rosary-cues/*.json');

/** A voice's cues, or null when there are none for it (the room then leaves the beads to the family). */
export async function loadVoiceCues(voiceId: string): Promise<VoiceCues | null> {
	const load = FILES[`./core/data/rosary-cues/${voiceId}.json`];
	if (!load) return null;
	try {
		return (await load()).default;
	} catch {
		return null;
	}
}
