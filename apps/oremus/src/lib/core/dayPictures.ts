/**
 * Today's picture: one chosen for every day (by its Gospel, feast or season), with the "Look closely"
 * note written for it, and the SSPX discipline of fast and abstinence for the day.
 *
 * The table is built by scripts/day-pictures.py from the family's picture workshop; the pictures
 * themselves are media (art/day/ID.jpg), bundled with the TV app like the rest.
 */
import table from './data/dayPictures.json';

export interface DayPicture {
	/** Path under /media/art/. */
	file: string;
	w: number;
	h: number;
	/** The picture's name, and its maker and date. */
	title: string;
	by: string;
	/** The book it was painted in and the museum that keeps it ('' for a painting on its own). */
	kept: string;
	/** What the scene shows, in a sentence or two ('' when the library has none). */
	caption: string;
	/** What to look for, for a small child. */
	note: string;
}

const PICTURES = table.pictures as Record<string, DayPicture>;
const DAYS = table.days as unknown as Record<string, [string, number]>;

/** The picture chosen for a day, or null for a year the table does not cover. */
export function dayPictureFor(iso: string): DayPicture | null {
	return PICTURES[DAYS[iso]?.[0] ?? ''] ?? null;
}

/** One picture of the library by its number (the Rosary uses the Coronation of the Virgin), or null. */
export function pictureById(id: string): DayPicture | null {
	return PICTURES[id] ?? null;
}

/** Fast and abstinence as the SSPX keeps them, or null for a year the table does not cover. */
export function disciplineFor(iso: string): { fast: boolean; abstinence: boolean } | null {
	const flags = DAYS[iso]?.[1];
	return flags === undefined ? null : { abstinence: (flags & 1) !== 0, fast: (flags & 2) !== 0 };
}
