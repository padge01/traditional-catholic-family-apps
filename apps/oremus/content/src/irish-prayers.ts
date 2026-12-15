/**
 * Finds the reviewed Irish of a prayer (irish-texts.ts) by the English it is said for, so the English and the Irish
 * can never drift apart: an English line with no Irish beside it stops the build.
 */
import * as v from 'valibot';
import { IRISH_TEXTS, type IrishBook, type IrishItem } from './irish-texts.ts';

export { IRISH_TEXTS, type IrishBook, type IrishItem };
export type IrishKey = (typeof IRISH_TEXTS)[number]['key'];

const line = v.pipe(v.string(), v.check((text) => text === text.trim(), 'Untrimmed line'));
const IrishItemSchema = v.pipe(
	v.object({
		key: v.pipe(v.string(), v.regex(/^[a-z-]+$/)),
		title: v.pipe(v.string(), v.nonEmpty()),
		source: v.optional(v.object({ name: v.pipe(v.string(), v.nonEmpty()), url: v.optional(v.pipe(v.string(), v.url(), v.startsWith('https://'))), respelled: v.optional(v.boolean()) })),
		rows: v.pipe(
			v.array(v.tuple([line, line, v.picklist(['book', 'published', 'snippet', 'mine'])])),
			v.nonEmpty(),
			v.check((rows) => rows.every(([en, ga]) => !en === !ga), 'A blank line in one language only')
		)
	}),
	v.check((item) => !!item.source === item.rows.some(([, ga, from]) => ga && from !== 'mine'), 'A printed line needs its book, and only then')
);

const items = new Map(v.parse(v.array(IrishItemSchema), IRISH_TEXTS).map((item) => [item.key, item]));
const lookup = new Map(
	[...items.values()].map((item) => {
		const byEnglish = new Map<string, string>();
		for (const [en, ga] of item.rows) {
			if (byEnglish.has(en) && byEnglish.get(en) !== ga) throw new Error(`Two Irish lines for “${en}” in ${item.key}`);
			byEnglish.set(en, ga);
		}
		return [item.key, byEnglish];
	})
);

export function irishItem(key: IrishKey) {
	return items.get(key)!;
}

/** The Irish said for one English line of a prayer. */
export function irishLine(key: IrishKey, en: string): string {
	const ga = lookup.get(key)!.get(en);
	if (ga === undefined) throw new Error(`No Irish for “${en}” in ${key}`);
	return ga;
}

/** A whole prayer in Irish, line for line with its English (blank lines between stanzas included). */
export function irishProse(key: IrishKey, en: string): string {
	const rows = irishItem(key).rows;
	if (rows.map(([english]) => english).join('\n') !== en) throw new Error(`The Irish of ${key} is not set out for this English`);
	return rows.map(([, ga]) => ga).join('\n');
}

/** Says where a prayer's Irish comes from: `name` is the book to link to `url`, when there is one. */
export interface IrishCredit {
	text: string;
	name?: string;
	url?: string;
}

/** Where a prayer's Irish comes from, in one sentence: the printed book, and whether any of it is our own wording. */
export function irishCredit(key: IrishKey): IrishCredit {
	const { source, rows } = irishItem(key);
	if (!source) return { text: 'Irish: our own translation, as none was found in print.' };
	const ours = rows.some(([, ga, from]) => from === 'mine' && ga && ga !== 'Amen.');
	const spelling = source.respelled ? ', in modern spelling' : '';
	return {
		text: `Irish from ${source.name}${spelling}${ours ? '; the rest is our own translation' : ''}.`,
		name: source.name,
		url: source.url
	};
}

/** A family prayer in Irish, with where its Irish comes from. */
export interface IrishPrayer {
	text: string;
	credit: IrishCredit;
}

export const irishPrayer = (key: IrishKey, text: string): IrishPrayer => ({ text, credit: irishCredit(key) });
