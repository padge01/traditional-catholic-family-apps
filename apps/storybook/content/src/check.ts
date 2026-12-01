/**
 * Turns one book.json into the Book the apps read, listing everything wrong with it. Pure: the build passes in
 * `find`, which says what a file in the book's folder is really called (it may be kept in another encoding).
 */
import { wordCount } from '@storybook-app/core/words';
import type { Book, Page, Reading, SourceBook, SourceListen, Timing } from './schema.ts';

/** A file's real path inside the media folder, or undefined when it is missing. */
export type Find = (path: string) => string | undefined;

/** How far a time may sit outside where it should be (seconds) before it is reported. */
const SLACK = 0.5;

export function checkTimings(timings: Timing[], pages: { text: string[]; heading?: string; moral?: string }[], duration: number): string[] {
	const problems: string[] = [];
	if (timings.length !== pages.length) return [`has times for ${timings.length} pages, but the book has ${pages.length}`];
	let last = 0;
	timings.forEach((t, i) => {
		const p = `page ${i + 1}`;
		const words = wordCount(pages[i]);
		if (t.times.length !== words) problems.push(`${p}: ${t.times.length} word times for ${words} words`);
		if (t.start + 0.01 < last) problems.push(`${p}: starts at ${t.start}s, before the page before it (${last}s)`);
		if (t.start > duration + SLACK) problems.push(`${p}: starts at ${t.start}s, after the reading ends (${duration}s)`);
		last = Math.max(last, t.start);
		t.times.forEach((w, j) => {
			if (j > 0 && w + 0.01 < t.times[j - 1]) problems.push(`${p}: word ${j + 1} is timed before word ${j}`);
			if (w > duration + SLACK) problems.push(`${p}: word ${j + 1} at ${w}s is after the reading ends (${duration}s)`);
		});
	});
	return problems;
}

export function checkBook(src: SourceBook, folder: string, shelf: string, find: Find): { book: Book; problems: string[] } {
	const problems: string[] = [];
	const at = (rel: string, what: string): string => {
		const found = find(`${folder}/${rel}`);
		if (!found) problems.push(`${what} ${rel} is missing`);
		return found ?? `${folder}/${rel}`;
	};
	if (src.slug !== folder) problems.push(`its slug is "${src.slug}" but its folder is "${folder}"`);

	const pages: Page[] = src.pages.map(({ start: _s, times: _t, img, ...rest }, i) => ({ img: at(img, `page ${i + 1}'s picture`), ...rest }));
	const bookTimings: Timing[] = src.pages.map(({ start, times }) => ({ start, times }));

	const sources = src.readings ?? [{ id: 'main', label: undefined, audio: src.audio, duration: src.duration, pages: undefined }];
	const readings: Reading[] = sources.map((r) => {
		const timings = r.pages ?? bookTimings;
		for (const p of checkTimings(timings, src.pages, r.duration)) problems.push(`reading "${r.id}": ${p}`);
		return {
			id: r.id,
			...(sources.length > 1 && r.label ? { label: r.label } : {}),
			audio: at(r.audio, `reading "${r.id}"'s recording`),
			duration: r.duration,
			timings
		};
	});
	if (src.readings && !src.readings.some((r) => r.audio === src.audio))
		problems.push(`its audio ${src.audio} is not one of its readings`);
	if (new Set(readings.map((r) => r.id)).size !== readings.length) problems.push('two readings share an id');

	// The small cover the TV's shelf uses: named in book.json, or found beside the cover as <cover>.thumb.webp.
	const thumb = src.coverThumb
		? at(src.coverThumb, 'the cover thumbnail')
		: find(`${folder}/${src.cover.replace(/\.[^.]+$/, '.thumb.webp')}`);

	const book: Book = {
		slug: src.slug,
		title: src.title,
		author: src.author,
		blurb: src.blurb,
		credits: src.credits,
		cover: at(src.cover, 'the cover'),
		...(thumb ? { coverThumb: thumb } : {}),
		coverW: src.coverW,
		coverH: src.coverH,
		shelf,
		readings,
		...(src.music ? { music: { ...src.music, audio: at(src.music.audio, 'the music') } } : {}),
		...(src.video
			? {
					film: {
						label: src.video.label,
						file: at(src.video.file, 'the film'),
						duration: src.video.duration,
						...(src.video.poster ? { poster: at(src.video.poster, "the film's poster") } : {}),
						...(src.video.captions ? { captions: at(src.video.captions, "the film's captions") } : {})
					}
				}
			: {}),
		pages
	};
	return { book, problems };
}

export function checkListen(src: SourceListen, find: Find): { listen: SourceListen; problems: string[] } {
	const problems: string[] = [];
	const at = (rel: string, what: string): string => {
		const found = find(`_listen/${rel}`);
		if (!found) problems.push(`${what}: ${rel} is missing`);
		return found ?? `_listen/${rel}`;
	};
	const unique = (ids: string[], what: string) => {
		const seen = new Set<string>();
		for (const id of ids) {
			if (seen.has(id)) problems.push(`two ${what} share the id "${id}"`);
			seen.add(id);
		}
	};
	unique([...src.audiobooks.map((a) => a.id), ...src.music.map((m) => m.id)], 'audiobooks or music');
	const listen: SourceListen = {
		audiobooks: src.audiobooks.map((a) => {
			unique(a.chapters.map((c) => c.id), `chapters of ${a.id}`);
			return {
				...a,
				cover: at(a.cover, `${a.id}'s cover`),
				chapters: a.chapters.map((c) => ({
					...c,
					file: at(c.file, `${a.id} ${c.id}`),
					...(c.cover ? { cover: at(c.cover, `${a.id} ${c.id}'s picture`) } : {})
				}))
			};
		}),
		music: src.music.map((m) => ({ ...m, file: at(m.file, m.id), cover: at(m.cover, `${m.id}'s picture`) })),
		gallery: src.gallery.map((g) => ({ ...g, file: at(g.file, `the painting "${g.title}"`) }))
	};
	return { listen, problems };
}
