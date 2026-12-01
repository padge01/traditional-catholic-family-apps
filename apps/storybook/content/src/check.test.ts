import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { checkBook, checkListen, checkTimings } from './check.ts';
import { Book, SourceBook } from './schema.ts';

const page = (start: number, times: number[], text: string[]) => ({ img: 'p01.jpg', w: 600, h: 800, start, times, text });

const source = (over: Partial<SourceBook> = {}): SourceBook => ({
	slug: 'the-mice',
	title: 'The Mice',
	author: 'A. Writer',
	blurb: 'Two mice.',
	credits: ['Text: public domain.'],
	cover: 'cover.jpg',
	coverW: 600,
	coverH: 800,
	audio: 'audio.mp3',
	duration: 10,
	pages: [page(0, [0.2, 0.6], ['Two mice']), page(4, [4.1, 4.5, 5.2], ['ran very fast.'])],
	...over
});

/** Everything exists, and audio.mp3 is really kept as audio.m4a. */
const find = (p: string) => p.replace(/audio\.mp3$/, 'audio.m4a');

describe('checkTimings', () => {
	const pages = [{ text: ['Two mice'] }, { text: ['ran very fast.'] }];

	it('passes times that fit the words and the recording', () => {
		expect(checkTimings([{ start: 0, times: [0.2, 0.6] }, { start: 4, times: [4.1, 4.5, 5.2] }], pages, 10)).toEqual([]);
	});

	it('reports a missing word time, a word timed early, a page out of order and times past the end', () => {
		expect(checkTimings([{ start: 5, times: [0.2] }, { start: 4, times: [4.5, 4.1, 12] }], pages, 10)).toEqual([
			'page 1: 1 word times for 2 words',
			'page 2: starts at 4s, before the page before it (5s)',
			'page 2: word 2 is timed before word 1',
			'page 2: word 3 at 12s is after the reading ends (10s)'
		]);
	});

	it('reports times for the wrong number of pages', () => {
		expect(checkTimings([{ start: 0, times: [] }], pages, 10)).toEqual(['has times for 1 pages, but the book has 2']);
	});
});

describe('checkBook', () => {
	it('makes the book the apps read: one reading with page times, real file names, paths from the media folder', () => {
		const { book, problems } = checkBook(source(), 'the-mice', 'stories', find);
		expect(problems).toEqual([]);
		expect(v.safeParse(Book, book).success).toBe(true);
		expect(book.readings).toEqual([
			{
				id: 'main',
				audio: 'the-mice/audio.m4a',
				duration: 10,
				timings: [
					{ start: 0, times: [0.2, 0.6] },
					{ start: 4, times: [4.1, 4.5, 5.2] }
				]
			}
		]);
		expect(book.pages[0]).toEqual({ img: 'the-mice/p01.jpg', w: 600, h: 800, text: ['Two mice'] });
		expect(book.shelf).toBe('stories');
		expect(book.coverThumb).toBe('the-mice/cover.thumb.webp'); // found beside the cover
	});

	it('has no thumbnail when none is named or beside the cover', () => {
		const { book } = checkBook(source(), 'the-mice', 'stories', (p) => (p.includes('.thumb.') ? undefined : p));
		expect(book.coverThumb).toBeUndefined();
	});

	it('names each reader only when there is more than one, and uses the book times for a reader without its own', () => {
		const { book, problems } = checkBook(
			source({
				readings: [
					{ id: 'first', label: 'First Reader', audio: 'audio.mp3', duration: 10 },
					{ id: 'second', label: 'Second Reader', audio: 'second.mp3', duration: 20, pages: [{ start: 1, times: [1, 2] }, { start: 8, times: [8, 9, 10] }] }
				]
			}),
			'the-mice',
			'stories',
			find
		);
		expect(problems).toEqual([]);
		expect(book.readings.map((r) => [r.id, r.label, r.timings[1].start])).toEqual([
			['first', 'First Reader', 4],
			['second', 'Second Reader', 8]
		]);
	});

	it('reports missing files, a slug that is not its folder, and audio that is none of its readings', () => {
		const { problems } = checkBook(
			source({ readings: [{ id: 'other', label: 'Other', audio: 'other.mp3', duration: 10 }] }),
			'mice',
			'stories',
			(p) => (p.endsWith('.jpg') ? undefined : p)
		);
		expect(problems).toEqual([
			'its slug is "the-mice" but its folder is "mice"',
			"page 1's picture p01.jpg is missing",
			"page 2's picture p01.jpg is missing",
			'its audio audio.mp3 is not one of its readings',
			'the cover cover.jpg is missing'
		]);
	});
});

describe('the source format', () => {
	it('refuses unknown fields and paths that climb out of the media folder', () => {
		expect(v.safeParse(SourceBook, { ...source(), colour: 'red' }).success).toBe(false);
		expect(v.safeParse(SourceBook, source({ cover: '../secret.jpg' })).success).toBe(false);
		expect(v.safeParse(SourceBook, source({ cover: '.hidden/cover.jpg' })).success).toBe(false);
		expect(v.safeParse(SourceBook, source({ cover: '/etc/cover.jpg' })).success).toBe(false);
	});
});

describe('checkListen', () => {
	it('reports missing files and repeated ids', () => {
		const { problems } = checkListen(
			{
				audiobooks: [
					{ id: 'tales', title: 'Tales', subtitle: 'Read aloud', cover: 'gallery/tales.jpg', chapters: [
						{ id: 'one', title: 'One', file: 'audio/one.mp3', duration: 60 },
						{ id: 'one', title: 'Two', file: 'audio/two.mp3', duration: 60 }
					] }
				],
				music: [{ id: 'tales', title: 'Air', subtitle: 'Strings', file: 'audio/air.mp3', duration: 300, cover: 'gallery/air.jpg' }],
				gallery: []
			},
			(p) => (p.endsWith('two.mp3') ? undefined : p)
		);
		expect(problems).toEqual([
			'two audiobooks or music share the id "tales"',
			'two chapters of tales share the id "one"',
			'tales one: audio/two.mp3 is missing'
		]);
	});
});
