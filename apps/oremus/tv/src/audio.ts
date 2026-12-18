import * as v from 'valibot';
import { isPublicRosaryVoice, PUBLIC_ROSARIES } from '@oremus/content/sung-rosary';
import { cueStarts, type Lang, type RosarySetId } from '@oremus/content/rosary';
import type { RosaryStep } from './rosary-steps';
import { bundledAssetUri, readBundledJson, rosaryCatalogPath } from './lib/bundled-assets';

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

export function loadRosaryAudioCatalog(): Promise<RosaryAudioCatalog | null> {
	if (!catalogPromise) {
		catalogPromise = readBundledJson(rosaryCatalogPath)
			.then((raw) => (raw ? v.parse(RosaryAudioCatalogSchema, raw) : null))
			.catch(() => {
				// Offer the public voices for now and read the home's own again next time.
				catalogPromise = undefined;
				return null;
			})
			.then((local) => ({
				default: local?.default,
				// A home's own voices first; one that repeats a public recording is left for the public copy.
				voices: [
					...(local?.voices ?? []).filter((voice) => !isPublicRosaryVoice(voice.id)),
					...PUBLIC_ROSARIES.map(({ cues: _cues, ...voice }) => voice)
				]
			}));
	}
	return catalogPromise;
}

/** The recordings, the one to start with, and its bead times: all a page needs to show its player at once. */
export async function loadRecordings() {
	const catalog = await loadRosaryAudioCatalog();
	const voiceId = (catalog && defaultVoiceId(catalog)) || null;
	return { catalog, voiceId, cues: voiceId ? await loadVoiceCues(voiceId) : undefined };
}

/** Loads optional bead timestamp cues for a voice (`audio/cues/<voiceId>.json`); returns null when absent. */
export function loadVoiceCues(voiceId: string): Promise<VoiceCues | null> {
	const bundled = PUBLIC_ROSARIES.find((voice) => voice.id === voiceId);
	if (bundled) return Promise.resolve(v.parse(VoiceCuesSchema, bundled.cues));
	let cached = cuesCache.get(voiceId);
	if (!cached) {
		cached = readBundledJson(`audio/cues/${encodeURIComponent(voiceId)}.json`)
			.then((raw) => (raw ? v.parse(VoiceCuesSchema, raw) : null))
			.catch(() => {
				cuesCache.delete(voiceId);
				return null;
			});
		cuesCache.set(voiceId, cached);
	}
	return cached;
}

/** Resolves a voice's file path for the chosen mystery set into a platform asset URI. */
export function audioTrackUri(voice: RosaryVoice, setId: RosarySetId): string {
	return bundledAssetUri(voice.files[setId]);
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

const startsOf = new WeakMap<SetCues, Map<string, number>>();

/** Returns the recording timestamp (seconds) for a given Rosary step, or null if that step has no usable cue. */
export function audioTimeForStep(step: RosaryStep, setCues: SetCues | null | undefined): number | null {
	if (!setCues || !step.cueId) return null;
	let starts = startsOf.get(setCues);
	if (!starts) startsOf.set(setCues, (starts = cueStarts(setCues)));
	// The first TV page says the Sign of the Cross and the Creed together; it starts at whichever has a cue.
	return starts.get(step.cueId) ?? (step.cueId === 'o:sign' ? starts.get('o:creed') : undefined) ?? null;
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
