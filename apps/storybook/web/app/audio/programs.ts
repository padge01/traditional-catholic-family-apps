/** The player's programs, made from the library: an audiobook's chapters, the music, a picture book's readings. */
import type { Audiobook, Book, MusicTrack } from '~/lib/content';
import { pageAt } from '@storybook-app/core/timing';
import type { Program } from './player';

export function audiobookProgram(book: Audiobook): Program {
	return {
		kind: 'audiobook',
		id: book.id,
		title: book.title,
		subtitle: book.subtitle,
		cover: book.cover,
		href: `/listen/${book.id}`,
		tracks: book.chapters.map((c) => ({ id: c.id, title: c.title, file: c.file, duration: c.duration, cover: c.cover }))
	};
}

export const MUSIC_ID = 'music';

/** All the music, as one list that repeats (calm music to fall asleep to). */
export function musicProgram(music: MusicTrack[]): Program {
	return {
		kind: 'music',
		id: MUSIC_ID,
		title: 'Music',
		subtitle: 'Storybook',
		cover: music[0]?.cover ?? '',
		href: '/music',
		tracks: music.map((m) => ({ id: m.id, title: m.title, file: m.file, duration: m.duration, cover: m.cover }))
	};
}

/** A picture book: one track per reading (each its own recording of the whole book). */
export function bookProgram(book: Book): Program {
	return {
		kind: 'book',
		id: book.slug,
		title: book.title,
		subtitle: book.author,
		cover: book.coverThumb ?? book.cover,
		href: `/book/${book.slug}`,
		tracks: book.readings.map((r) => ({ id: r.id, title: r.label ?? book.title, file: r.audio, duration: r.duration })),
		pages: { count: book.pages.length, at: (index, time) => pageAt(book.readings[index]?.timings ?? [], time) }
	};
}

export function bookMusicId(slug: string) {
	return `book-music:${slug}`;
}

/** Background music played underneath a picture book when a parent chooses "I'll read". */
export function bookMusicProgram(book: Book): Program | null {
	if (!book.music) return null;
	return {
		kind: 'music',
		id: bookMusicId(book.slug),
		title: book.title,
		subtitle: book.music.label,
		cover: book.coverThumb ?? book.cover,
		href: `/book/${book.slug}`,
		tracks: [{ id: 'music', title: book.title, file: book.music.audio, duration: book.music.duration }]
	};
}
