import * as v from 'valibot';
import { Mass, Pictures, Stories, Year } from '@oremus/content/schema';
import { FullMassIndex, FullMassPage } from '@oremus/content/full-mass';
import { OfficeBook, OfficeMonth } from '@oremus/content/office';
import { FAMILY_PRAYERS, REGINA_CAELI, prayerTextKey, type FamilyPrayer } from '@oremus/content/prayers';
import { readDelivery, type Delivery } from './delivery';

export const maxBytes = 8 * 1024 ** 2;
const revision = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(2147483647));
export const Pointer = v.strictObject({
	revision,
	bytes: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(maxBytes)),
	sha256: v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/))
});
const version = v.pipe(v.string(), v.regex(/^[a-f0-9]{16}$/));
const Patch = v.strictObject({
	platform: v.literal('native'), baseline: version, version, revision,
	files: v.record(v.string(), v.string()), tracks: v.unknown()
});
const text = v.pipe(v.string(), v.nonEmpty());
const keys = [...FAMILY_PRAYERS, REGINA_CAELI].map(prayerTextKey);
const PrayerBook = v.record(v.picklist(keys), v.strictObject({
	en: text, la: text,
	ga: v.optional(v.strictObject({
		text,
		credit: v.strictObject({ text, name: v.optional(text), url: v.optional(v.pipe(text, v.url(), v.startsWith('https://'))) })
	}))
}));

export interface Edition {
	delivery: Delivery;
	books: Map<string, unknown>;
	prayers?: v.InferOutput<typeof PrayerBook>;
	revision: number;
}

export function revisedPrayer(prayer: FamilyPrayer, edition?: Edition): FamilyPrayer {
	const words = edition?.prayers?.[prayerTextKey(prayer)];
	return words ? { ...prayer, ...words, ga: words.ga } : prayer;
}

function parseBook(path: string, value: unknown) {
	if (path === 'content/stories.json') return v.parse(Stories, value);
	if (path === 'content/pictures.json') {
		const pictures = v.parse(Pictures, value);
		if (Object.values(pictures).some(picture => !/^(?:[\w-]+\/)?[\w-]+\.jpg$/.test(picture.file))) throw new Error('Invalid painting');
		return pictures;
	}
	if (/^content\/calendar\/\d{4}\.json$/.test(path)) {
		const year = v.parse(Year, value);
		if (path !== `content/calendar/${year.year}.json` || year.days.length < 365 || year.days.some((day, index) =>
			day.date !== new Date(Date.UTC(year.year, 0, index + 1)).toISOString().slice(0, 10) ||
			(day.mass !== undefined && !/^[\w-]+$/.test(day.mass))) || year.days.at(-1)?.date !== `${year.year}-12-31`) throw new Error('Incomplete calendar');
		return year;
	}
	if (/^content\/missal\/[\w-]+\.json$/.test(path)) return v.parse(Mass, value);
	if (path === 'content/full-mass/index.json') return v.parse(FullMassIndex, value);
	if (/^content\/full-mass\/[a-f0-9]{16}\.json$/.test(path)) return v.parse(FullMassPage, value);
	if (/^content\/office\/common-[a-f0-9]{16}\.json$/.test(path)) return v.parse(OfficeBook, value);
	if (/^content\/office\/\d{4}-\d{2}\.json$/.test(path)) return v.parse(OfficeMonth, value);
	throw new Error('Unexpected update file');
}

export function parseUpdate(body: string, installed: Delivery, expected: number): Edition {
	const patch = v.parse(Patch, JSON.parse(body));
	if (patch.revision !== expected || !installed.base.endsWith(`/${patch.baseline}`)) throw new Error('Incompatible release');
	const delivery = readDelivery({ base: installed.base.slice(0, -16) + patch.version, tracks: patch.tracks });
	if (!delivery) throw new Error('Invalid recordings');
	const edition: Edition = { delivery, books: new Map(), revision: expected };
	for (const [path, source] of Object.entries(patch.files)) {
		const value = JSON.parse(source);
		if (path === 'family-prayers.json') {
			edition.prayers = v.parse(PrayerBook, value);
			if (Object.keys(edition.prayers).length !== keys.length) throw new Error('Incomplete prayer book');
		} else edition.books.set(path, parseBook(path, value));
	}
	return edition;
}
