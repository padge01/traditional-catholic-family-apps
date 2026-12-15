import * as v from 'valibot';
import { PUBLIC_CHANT } from '@oremus/content/chant';
import { SUNG_ROSARY } from '@oremus/content/sung-rosary';

const paths = [...PUBLIC_CHANT.tracks.map(track => track.file), ...Object.values(SUNG_ROSARY.files)];
const track = v.object({
	bytes: v.pipe(v.number(), v.integer(), v.minValue(1)),
	sha256: v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/))
});
const delivery = v.object({
	updates: v.optional(v.literal(1)),
	base: v.pipe(v.string(), v.regex(/^https:\/\/(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[\w-]+)*\/[a-f0-9]{16}$/)),
	tracks: v.record(v.picklist(paths), track)
});

export type Delivery = v.InferOutput<typeof delivery>;
export type Track = v.InferOutput<typeof track>;

export function readDelivery(value: unknown): Delivery | null {
	const result = v.safeParse(delivery, value);
	if (!result.success || !paths.every(path => Object.hasOwn(result.output.tracks, path))) return null;
	return result.output;
}

export function fullPicture(base: string, uri: string) {
	const path = uri.match(/\/oremus\/(media\/(?:[\w-]+\/)?[\w-]+\.jpg)$/)?.[1];
	return path ? `${base}/${path}` : null;
}
