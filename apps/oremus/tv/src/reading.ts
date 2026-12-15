import { chosen, mainMassIndex, massParts, type Part } from '@oremus/content/mass';
import type { Mass } from '@oremus/content/schema';
import { paginateMissalLines } from './pagination';

export type ReadingLanguage = 'en' | 'la';
export type ReadingPosition = { section: number; page: number };

export function massForm(mass: Mass, form: string | null) {
	const index = chosen(form, mass.masses.length, mainMassIndex(mass));
	return { index, parts: massParts(mass.masses[index]?.parts ?? []) };
}

export function readingPages(parts: Part[], language: ReadingLanguage) {
	return parts.map((part) => {
		const lines = part[language];
		const first = lines[0];
		const english = part.en[0];
		const heading = Array.isArray(english) && english[0] === 'h' && english[1] === part.title &&
			Array.isArray(first) && first[0] === 'h' && first.length === 2 ? first[1] : undefined;
		const pages = paginateMissalLines(heading ? lines.slice(1) : lines, 528, 48);
		return { title: heading || part.title, pages };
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
