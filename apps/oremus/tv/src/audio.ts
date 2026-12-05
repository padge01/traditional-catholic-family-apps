/**
 * Runtime loader for optional local Rosary recordings (`public/audio/rosary.json`) and their timestamp cue files
 * (`public/audio/cues/<voiceId>.json`), validated with Valibot.
 * Recordings and cue files live outside git so public builds work cleanly with zero audio files present.
 */
import * as v from 'valibot';
import type { Lang, RosarySetId } from '@oremus/content/rosary';
import type { RosaryStep } from './rosary-steps';

export const RosaryVoiceSchema = v.object({
	id: v.string(),
	label: v.string(),
	detail: v.optional(v.string()),
	lang: v.picklist(['en', 'la']),
	files: v.object({
		joyful: v.string(),
		sorrowful: v.string(),
		glorious: v.string()
	})
});

export const RosaryAudioCatalogSchema = v.object({
	default: v.optional(v.string()),
	voices: v.array(RosaryVoiceSchema)
});

export const SetCuesSchema = v.object({
	duration: v.number(),
	beadsOnly: v.optional(v.boolean()),
	steps: v.record(v.string(), v.array(v.nullable(v.number()))),
	extras: v.optional(v.array(v.tuple([v.number(), v.string()])))
});

export const VoiceCuesSchema = v.object({
	joyful: v.optional(SetCuesSchema),
	sorrowful: v.optional(SetCuesSchema),
	glorious: v.optional(SetCuesSchema)
});

export type RosaryVoice = v.InferOutput<typeof RosaryVoiceSchema>;
export type RosaryAudioCatalog = v.InferOutput<typeof RosaryAudioCatalogSchema>;
export type SetCues = v.InferOutput<typeof SetCuesSchema>;
export type VoiceCues = v.InferOutput<typeof VoiceCuesSchema>;

let catalogPromise: Promise<RosaryAudioCatalog | null> | undefined;
const cuesCache = new Map<string, Promise<VoiceCues | null>>();

/** Loads the optional Rosary audio catalog if present on this installation; returns null when absent. */
export function loadRosaryAudioCatalog(): Promise<RosaryAudioCatalog | null> {
	if (!catalogPromise) {
		catalogPromise = fetch('/audio/rosary.json')
			.then((res) => (res.ok ? res.json() : null))
			.then((raw) => (raw ? v.parse(RosaryAudioCatalogSchema, raw) : null))
			.catch(() => null);
	}
	return catalogPromise;
}

/** Loads optional bead timestamp cues for a voice (`/audio/cues/<voiceId>.json`); returns null when absent. */
export function loadVoiceCues(voiceId: string): Promise<VoiceCues | null> {
	let cached = cuesCache.get(voiceId);
	if (!cached) {
		cached = fetch(`/audio/cues/${encodeURIComponent(voiceId)}.json`)
			.then((res) => (res.ok ? res.json() : null))
			.then((raw) => (raw ? v.parse(VoiceCuesSchema, raw) : null))
			.catch(() => null);
		cuesCache.set(voiceId, cached);
	}
	return cached;
}

/** Resolves a voice's file path for the chosen mystery set into a clean public URI. */
export function audioTrackUri(voice: RosaryVoice, setId: RosarySetId): string {
	const file = voice.files[setId];
	return file.startsWith('/') ? file : `/${file}`;
}

/** Formats playback seconds as `m:ss` (or `h:mm:ss` for long chant tracks). */
export function formatAudioTime(seconds: number): string {
	if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
	const total = Math.floor(seconds);
	const h = Math.floor(total / 3600);
	const m = Math.floor((total % 3600) / 60);
	const s = total % 60;
	const pad = (n: number) => String(n).padStart(2, '0');
	return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function defaultVoiceId(catalog: RosaryAudioCatalog | null): string | null {
	if (!catalog || catalog.voices.length === 0) return null;
	if (catalog.default && catalog.voices.some((voice) => voice.id === catalog.default)) {
		return catalog.default;
	}
	return catalog.voices[0].id;
}

export function voiceLang(catalog: RosaryAudioCatalog | null, voiceId: string | null): Lang | null {
	if (!catalog || !voiceId) return null;
	return catalog.voices.find((voice) => voice.id === voiceId)?.lang ?? null;
}

/** First valid timestamp in a cue array (seconds), or null if absent. */
function firstCueTime(times: (number | null)[] | undefined): number | null {
	if (!times) return null;
	for (const t of times) {
		if (typeof t === 'number' && Number.isFinite(t) && t >= 0) return t;
	}
	return null;
}

/** Returns the recording timestamp (seconds) for a given Rosary step, or null if that step has no cue. */
export function audioTimeForStep(step: RosaryStep, setCues: SetCues | null | undefined): number | null {
	if (!setCues || !step.cueId) return null;
	const direct = firstCueTime(setCues.steps[step.cueId]);
	if (direct !== null) return direct;
	// Opening step combines Sign of the Cross and Apostles' Creed; fall back to o:creed if o:sign is absent.
	if (step.cueId === 'o:sign') return firstCueTime(setCues.steps['o:creed']);
	return null;
}

/**
 * Given live playback `currentTime` (seconds), returns the matching `RosaryStep` index so beads and paintings
 * advance automatically in sync with the recording. Ignores non-monotonic/missing cues safely.
 */
export function stepIndexForAudioTime(
	steps: RosaryStep[],
	setCues: SetCues | null | undefined,
	currentTime: number
): number | null {
	if (!setCues || !Number.isFinite(currentTime) || currentTime < 0) return null;
	let matched: number | null = null;
	let lastT = -1;
	for (let i = 0; i < steps.length; i++) {
		const t = audioTimeForStep(steps[i], setCues);
		if (t === null || t < lastT) continue;
		lastT = t;
		if (t <= currentTime + 0.25) {
			matched = i;
		} else {
			break;
		}
	}
	// Before the very first timed prayer (e.g. spoken intro), stay on step 0.
	return matched ?? 0;
}

/** Returns an extra passage label (e.g. a spoken meditation between beads) if active at `currentTime`. */
export function extraLabelForAudioTime(
	steps: RosaryStep[],
	setCues: SetCues | null | undefined,
	currentTime: number
): string | null {
	if (!setCues?.extras?.length || !Number.isFinite(currentTime)) return null;
	// Build sorted boundary times of all prayer cues so we know when an extra ends.
	const cueTimes: number[] = [];
	for (const s of steps) {
		const t = audioTimeForStep(s, setCues);
		if (t !== null) cueTimes.push(t);
	}
	cueTimes.sort((a, b) => a - b);

	for (const [start, label] of setCues.extras) {
		if (!label || currentTime < start) continue;
		const nextCue = cueTimes.find((ct) => ct > start);
		if (nextCue === undefined || currentTime < nextCue) {
			return label;
		}
	}
	return null;
}
