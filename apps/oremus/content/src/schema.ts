/**
 * The content format every Oremus app reads (web, TV, Roku). Built by src/build.ts into ../web/public/content.
 * The calendar is the SSPX Ordo (ordo.fsspx.org, US calendar) and the Masses are Divinum Officium's (rubrics of 1960);
 * nothing here is worked out by our own rules.
 */
import * as v from 'valibot';

export const Color = v.picklist(['albus', 'ruber', 'viridis', 'violaceus', 'roseus', 'niger']);

export const Day = v.object({
	date: v.pipe(v.string(), v.isoDate()),
	season: v.string(),
	feast: v.string(),
	/** "Bishop and Confessor" and the like, printed under the feast's name. */
	title: v.optional(v.string()),
	rank: v.picklist(['1', '2', '3', '4']),
	color: Color,
	kind: v.string(),
	commemorations: v.array(v.string()),
	holyDay: v.boolean(),
	fast: v.boolean(),
	abstinence: v.boolean(),
	/** A few sentences for children about the day, in our own words (data/day-stories.json). */
	story: v.string(),
	/** The day's Mass, an id in missal/ (several days share one Mass); missing where Divinum Officium has another feast. */
	mass: v.optional(v.string()),
	/** The day's picture (an id in pictures.json), when one has been chosen. */
	picture: v.optional(v.string())
});
export type Day = v.InferOutput<typeof Day>;

export const Year = v.object({ year: v.number(), source: v.string(), days: v.array(Day) });
export type Year = v.InferOutput<typeof Year>;

/** The children's stories: a feast's own, by the Ordo's name for it, and each season's for every other day. */
export const Stories = v.object({ seasons: v.record(v.string(), v.string()), feasts: v.record(v.string(), v.string()) });
export type Stories = v.InferOutput<typeof Stories>;

export const Picture = v.object({
	file: v.string(),
	title: v.string(),
	by: v.string(),
	kept: v.string(),
	caption: v.string(),
	note: v.string(),
	w: v.number(),
	h: v.number()
});
export type Picture = v.InferOutput<typeof Picture>;
export const Pictures = v.record(v.string(), Picture);

/**
 * One printed line of a Mass. `{{ }}` marks words printed in red (in a rubric line, the words printed in ink).
 *   0               a gap between paragraphs
 *   "text"          a line of the text
 *   ['h', t, note]  a heading
 *   ['r', t]        a rubric or a reference ("Luke 21:25-33")
 *   ['m', mark, t]  a line led by a mark (℣. ℟.)
 *   ['i', t]        a line said by the priest alone, or set apart ("Let us pray.")
 */
export const Line = v.union([
	v.literal(0),
	v.string(),
	v.tuple([v.literal('h'), v.string()]),
	v.tuple([v.literal('h'), v.string(), v.string()]),
	v.tuple([v.literal('r'), v.string()]),
	v.tuple([v.literal('m'), v.string(), v.string()]),
	v.tuple([v.literal('i'), v.string()])
]);
export type Line = v.InferOutput<typeof Line>;

/** A Mass, Latin beside English, part by part (Introit, Collect, Epistle, Gospel...). Christmas and All Souls have three. */
export const Mass = v.object({
	title: v.string(),
	masses: v.array(v.object({ name: v.string(), parts: v.array(v.object({ title: v.string(), la: v.array(Line), en: v.array(Line) })) }))
});
export type Mass = v.InferOutput<typeof Mass>;
