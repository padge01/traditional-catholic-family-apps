/**
 * Runtime loader for optional local Rosary recordings (`public/audio/rosary.json`), validated with Valibot.
 * Recordings live outside git so public builds work cleanly with zero audio files present.
 */
import * as v from 'valibot';
import type { Lang, RosarySetId } from '@oremus/content/rosary';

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

export type RosaryVoice = v.InferOutput<typeof RosaryVoiceSchema>;
export type RosaryAudioCatalog = v.InferOutput<typeof RosaryAudioCatalogSchema>;

let catalogPromise: Promise<RosaryAudioCatalog | null> | undefined;

/** Loads the optional Rosary audio catalog if present on this installation; returns null when absent. */
export function loadRosaryAudioCatalog(): Promise<RosaryAudioCatalog | null> {
	if (!catalogPromise) {
		catalogPromise = fetch('/audio/rosary.json')
			.then((res) => {
				if (!res.ok) return null;
				return res.json();
			})
			.then((raw) => (raw ? v.parse(RosaryAudioCatalogSchema, raw) : null))
			.catch(() => null);
	}
	return catalogPromise;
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
