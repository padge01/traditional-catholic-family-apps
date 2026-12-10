import type { Stories } from './schema.ts';

/**
 * The Sunday a weekday belongs to, when that weekday has no Mass of its own and says the Sunday's again:
 * "Feria V after II Sunday of Advent" belongs to "II Sunday of Advent", "Feria III after Septuagesima" to
 * "Septuagesima Sunday".
 */
export function sundayOf(feast: string): string | undefined {
	const numbered = /\bafter (?:the )?([IVX]+ Sunday (?:of|after) .+)$/.exec(feast);
	if (numbered) return numbered[1];
	const gesima = /\bafter (Septuagesima|Sexagesima|Quinquagesima)$/.exec(feast);
	return gesima ? `${gesima[1]} Sunday` : undefined;
}

/**
 * The children's story for a day: its feast's own where it has one; on a weekday, its Sunday's, so each week of a season
 * tells the story of that Sunday's Gospel; otherwise its season's.
 */
export function storyOf(stories: Stories, day: { feast: string; season: string }): string | undefined {
	const sunday = sundayOf(day.feast);
	return stories.feasts[day.feast] ?? (sunday ? stories.feasts[sunday] : undefined) ?? stories.seasons[day.season];
}
