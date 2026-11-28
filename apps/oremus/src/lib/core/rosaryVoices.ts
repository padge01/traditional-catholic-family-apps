/**
 * Who prays the Rosary aloud. The recordings live in the media pack, outside git; the pack's
 * audio/rosary.json says which it has:
 *
 *   { "default": "traditional",
 *     "voices": [{ "id": "traditional", "label": "Traditional Rosary", "detail": "English · Holy Ghost",
 *                  "lang": "en", "files": { "joyful": "audio/rosary-traditional-joyful.mp3", … } }] }
 *
 * A voice's id also names its cue file (data/rosary-cues/<id>.json), which lets the prayer room
 * follow it line by line. An older pack only names its narrator ({ "narrator": "…" }) and keeps the
 * recordings at audio/rosary-<set>.mp3; a public build has no manifest at all, and no recording.
 */
import type { RosarySetId } from './ordo.js';
import type { Lang } from './rosaryScript.js';

export interface RosaryVoice {
	id: string;
	label: string;
	/** A few words under the name: the language, the wording. */
	detail?: string;
	/** The language the recording is prayed in. */
	lang: Lang;
	/** Each set's recording, as a path in the media pack. */
	files: Partial<Record<RosarySetId, string>>;
}

export interface RosaryAudioManifest {
	narrator?: string;
	default?: string;
	voices?: unknown;
}

/** The narrator label when the media pack doesn't name one. */
export const GUIDED_FALLBACK_LABEL = 'Guided Rosary';

const SETS: RosarySetId[] = ['joyful', 'sorrowful', 'glorious'];
const SAFE_ID = /^[a-z0-9][a-z0-9-]{0,31}$/;
/** A recording's path: inside audio/, no dot-segments, an audio file. */
const SAFE_FILE = /^audio\/[A-Za-z0-9][A-Za-z0-9._/-]*\.(mp3|m4a|ogg|opus)$/;

function legacyVoice(narrator: string | null): RosaryVoice {
	return {
		id: narrator && /angelica/i.test(narrator) ? 'angelica' : 'guided',
		label: narrator ?? GUIDED_FALLBACK_LABEL,
		lang: 'en',
		files: { joyful: 'audio/rosary-joyful.mp3', sorrowful: 'audio/rosary-sorrowful.mp3', glorious: 'audio/rosary-glorious.mp3' }
	};
}

/** The voices a media pack offers, the default first. Anything malformed in the manifest is left out. */
export function voicesFrom(manifest: RosaryAudioManifest | null | undefined): RosaryVoice[] {
	const narrator = typeof manifest?.narrator === 'string' ? manifest.narrator.trim() || null : null;
	if (!Array.isArray(manifest?.voices)) return [legacyVoice(narrator)];
	const voices: RosaryVoice[] = [];
	for (const raw of manifest.voices as Record<string, unknown>[]) {
		if (!raw || typeof raw.id !== 'string' || !SAFE_ID.test(raw.id) || voices.some((v) => v.id === raw.id)) continue;
		const files: RosaryVoice['files'] = {};
		const given = (raw.files ?? {}) as Record<string, unknown>;
		for (const set of SETS) {
			const f = given[set];
			if (typeof f === 'string' && SAFE_FILE.test(f) && !f.includes('..')) files[set] = f;
		}
		if (!Object.keys(files).length) continue;
		voices.push({
			id: raw.id,
			label: typeof raw.label === 'string' && raw.label.trim() ? raw.label.trim() : GUIDED_FALLBACK_LABEL,
			detail: typeof raw.detail === 'string' && raw.detail.trim() ? raw.detail.trim() : undefined,
			lang: raw.lang === 'la' ? 'la' : 'en',
			files
		});
	}
	if (!voices.length) return [legacyVoice(narrator)];
	const first = voices.findIndex((v) => v.id === manifest?.default);
	if (first > 0) voices.unshift(...voices.splice(first, 1));
	return voices;
}

/** The voice to use: the family's saved choice if the pack still has it, otherwise the pack's default. */
export function pickVoice(voices: RosaryVoice[], saved: string | null | undefined): RosaryVoice {
	return voices.find((v) => v.id === saved) ?? voices[0];
}
