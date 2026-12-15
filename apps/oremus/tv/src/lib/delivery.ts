import * as v from 'valibot';
import { PUBLIC_CHANT } from '@oremus/content/chant';
import { PUBLIC_ROSARY_FILES } from '@oremus/content/rosary-voices';

/** Every recording a streaming build leaves out and plays from its host (the bells stay in the app). */
export const STREAMED_PATHS = [...PUBLIC_CHANT.tracks.map(track => track.file), ...PUBLIC_ROSARY_FILES];
/** A home's own recordings, served by the home server beside the public ones. */
const HOME_PATH = /^audio\/[\w.-]+\.(mp3|m4a)$/;

const track = v.object({
	bytes: v.pipe(v.number(), v.integer(), v.minValue(1)),
	sha256: v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/))
});
/** The public edition: a versioned HTTPS export that can also offer content updates. */
const published = v.object({
	updates: v.optional(v.literal(1)),
	base: v.pipe(v.string(), v.regex(/^https:\/\/(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[\w-]+)*\/[a-f0-9]{16}$/)),
	tracks: v.record(v.picklist(STREAMED_PATHS), track)
});
/** The home edition: the family's own server (the website's image), plain HTTP allowed on the home network. */
const home = v.object({
	home: v.literal(1),
	base: v.pipe(v.string(), v.regex(/^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?(?:\/[\w-]+)*$/)),
	tracks: v.record(v.union([v.picklist(STREAMED_PATHS), v.pipe(v.string(), v.regex(HOME_PATH))]), track)
});

export type Delivery = v.InferOutput<typeof published> | v.InferOutput<typeof home>;
export type Track = v.InferOutput<typeof track>;

export function readDelivery(value: unknown): Delivery | null {
	const result = v.safeParse(v.union([home, published]), value);
	if (!result.success || !STREAMED_PATHS.every(path => Object.hasOwn(result.output.tracks, path))) return null;
	return result.output;
}

/** True for the home edition, which carries its own full pictures and never checks for content updates. */
export const isHome = (delivery: Delivery | null) => Boolean(delivery && 'home' in delivery);

export function fullPicture(base: string, uri: string) {
	const path = uri.match(/\/oremus\/(media\/(?:[\w-]+\/)?[\w-]+\.jpg)$/)?.[1];
	return path ? `${base}/${path}` : null;
}
