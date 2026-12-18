import { chosen, mainMassIndex, massParts, type Part } from '@oremus/content/mass';
import type { Mass } from '@oremus/content/schema';
import { paginateMissalLines } from './pagination';

export type ReadingLanguage = 'en' | 'la';
export type ReadingPosition = { section: number; page: number };

export function massForm(mass: Mass, form: string | null) {
	const index = chosen(form, mass.masses.length, mainMassIndex(mass));
	return { index, parts: massParts(mass.masses[index]?.parts ?? []) };
}

/** Lift a part's printed opening heading into its title, keeping the source's own Latin title when there is one. */
export function liftHeading(part: Part, language: ReadingLanguage) {
	const lines = part[language];
	const first = lines[0];
	const english = part.en[0];
	if (Array.isArray(english) && english[0] === 'h' && english[1] === part.title &&
		Array.isArray(first) && first[0] === 'h' && first.length === 2) {
		return { title: first[1] || part.title, lines: lines.slice(1) };
	}
	return { title: part.title, lines };
}

/**
 * Where to land after switching to another Mass or view: the part with the same title, preferring the same place,
 * or the first part when the new text has no such part.
 */
export function samePart(from: Part[], active: number, to: Part[]) {
	const title = from[active]?.title;
	if (to[active]?.title === title) return active;
	return Math.max(0, to.findIndex((part) => part.title === title));
}

export function readingPages(parts: Part[], language: ReadingLanguage) {
	return parts.map((part) => {
		const { title, lines } = liftHeading(part, language);
		return { title, pages: paginateMissalLines(lines, 528, 48) };
	});
}

export function turnPage(
	sections: ReturnType<typeof readingPages>,
	{ section, page }: ReadingPosition,
	direction: -1 | 1
): ReadingPosition | undefined {
	const current = sections[section];
	if (!current) return;
	const nextPage = page + direction;
	if (nextPage >= 0 && nextPage < current.pages.length) return { section, page: nextPage };
	const next = sections[section + direction];
	if (next) return { section: section + direction, page: direction === 1 ? 0 : Math.max(0, next.pages.length - 1) };
}
