/**
 * Storybook's content format.
 *
 * `Source*` is what a media folder holds: one folder per picture book with its book.json (made by tools/), and
 * _listen/catalog.json for the audiobooks and music. The home folder and the public folder have the same format;
 * the public one simply has fewer books.
 *
 * `Catalog` and `Book` are what src/build.ts writes from it, and what every Storybook app reads (web, TV, Roku).
 * Every path in them is relative to the media folder, so an app joins it to wherever the media is served from.
 */
import * as v from 'valibot';

const text = v.pipe(v.string(), v.trim(), v.nonEmpty());
const id = v.pipe(v.string(), v.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'lower-case words joined by hyphens'));
const seconds = v.pipe(v.number(), v.finite(), v.minValue(0));
const positive = v.pipe(v.number(), v.finite(), v.gtValue(0));
const pixels = v.pipe(v.number(), v.integer(), v.gtValue(0));
/** A file inside the media folder: a relative path that cannot climb out of it. */
const file = v.pipe(
	v.string(),
	v.regex(/^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/, 'a relative path with no dot-folders')
);

export const Timing = v.strictObject({ start: seconds, times: v.array(seconds) });
export type Timing = v.InferOutput<typeof Timing>;

const pageText = {
	text: v.array(v.string()),
	heading: v.optional(v.string()),
	moral: v.optional(v.string()),
	/** Printed, not read aloud. */
	note: v.optional(v.string()),
	/** The title page. */
	title: v.optional(v.boolean()),
	/** Set as verse: line by line. */
	verse: v.optional(v.boolean())
};

// ---- What a media folder holds -------------------------------------------------------------------------------

export const SourcePage = v.strictObject({ img: file, w: pixels, h: pixels, start: seconds, times: v.array(seconds), ...pageText });

export const SourceReading = v.strictObject({
	id,
	label: text,
	audio: file,
	duration: positive,
	/** Times for this reader; when left out, the book's own page times. */
	pages: v.optional(v.array(Timing))
});

export const SourceBook = v.strictObject({
	slug: id,
	title: text,
	author: text,
	blurb: text,
	credits: v.array(text),
	cover: file,
	coverThumb: v.optional(file),
	coverW: pixels,
	coverH: pixels,
	audio: file,
	duration: positive,
	/** No longer used: the shelf comes from shelves.json. */
	collection: v.optional(v.string()),
	readings: v.optional(v.pipe(v.array(SourceReading), v.minLength(1))),
	music: v.optional(v.strictObject({ label: text, audio: file, duration: positive })),
	video: v.optional(
		v.strictObject({ label: text, file, duration: positive, poster: v.optional(file), captions: v.optional(file) })
	),
	pages: v.pipe(v.array(SourcePage), v.minLength(1))
});
export type SourceBook = v.InferOutput<typeof SourceBook>;

export const SourceListen = v.strictObject({
	audiobooks: v.array(
		v.strictObject({
			id,
			title: text,
			subtitle: text,
			cover: file,
			chapters: v.pipe(
				v.array(v.strictObject({ id, title: text, file, duration: positive, cover: v.optional(file) })),
				v.minLength(1)
			)
		})
	),
	music: v.array(v.strictObject({ id, title: text, subtitle: text, file, duration: positive, cover: file })),
	gallery: v.array(v.strictObject({ file, title: text, artist: text }))
});
export type SourceListen = v.InferOutput<typeof SourceListen>;

// ---- What the apps read --------------------------------------------------------------------------------------

export const Page = v.strictObject({ img: file, w: pixels, h: pixels, ...pageText });
export type Page = v.InferOutput<typeof Page>;

export const Reading = v.strictObject({
	id,
	/** Who reads it; left out when a book has only one reading. */
	label: v.optional(text),
	audio: file,
	duration: positive,
	/** One per page, in page order. */
	timings: v.array(Timing)
});
export type Reading = v.InferOutput<typeof Reading>;

export const Book = v.strictObject({
	slug: id,
	title: text,
	author: text,
	blurb: text,
	credits: v.array(text),
	cover: file,
	coverThumb: v.optional(file),
	coverW: pixels,
	coverH: pixels,
	shelf: id,
	readings: v.pipe(v.array(Reading), v.minLength(1)),
	/** Music to play under "I'll read". */
	music: v.optional(v.strictObject({ label: text, audio: file, duration: positive })),
	film: v.optional(
		v.strictObject({ label: text, file, duration: positive, poster: v.optional(file), captions: v.optional(file) })
	),
	/** Matching full audiobook id when this title also has a chaptered audiobook. */
	audiobookId: v.optional(id),
	pages: v.pipe(v.array(Page), v.minLength(1))
});
export type Book = v.InferOutput<typeof Book>;

/** What a shelf needs to show a book, without its pages. */
export const BookSummary = v.strictObject({
	slug: id,
	title: text,
	author: text,
	blurb: text,
	cover: file,
	coverThumb: v.optional(file),
	coverW: pixels,
	coverH: pixels,
	shelf: id,
	pages: pixels,
	/** The first reading's length. */
	duration: positive,
	readers: pixels,
	music: v.boolean(),
	film: v.boolean(),
	audiobookId: v.optional(id)
});
export type BookSummary = v.InferOutput<typeof BookSummary>;

export const Chapter = v.strictObject({ id, title: text, file, duration: positive, cover: v.optional(file) });
export const Audiobook = v.strictObject({
	id,
	title: text,
	subtitle: text,
	cover: file,
	/** Matching picture book slug when this audiobook also has an illustrated edition. */
	bookSlug: v.optional(id),
	chapters: v.pipe(v.array(Chapter), v.minLength(1))
});
export type Audiobook = v.InferOutput<typeof Audiobook>;
export const MusicTrack = v.strictObject({ id, title: text, subtitle: text, file, duration: positive, cover: file });
export const Painting = v.strictObject({ file, title: text, artist: text });

export const Catalog = v.strictObject({
	shelves: v.array(v.strictObject({ id, label: text, by: v.optional(text), books: v.pipe(v.array(id), v.minLength(1)) })),
	books: v.array(BookSummary),
	listen: v.strictObject({ audiobooks: v.array(Audiobook), music: v.array(MusicTrack), gallery: v.array(Painting) })
});
export type Catalog = v.InferOutput<typeof Catalog>;
