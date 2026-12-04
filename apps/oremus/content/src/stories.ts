import type { Stories } from './schema.ts';

/** The children's story for a day: its feast's own where it has one, otherwise its season's. */
export function storyOf(stories: Stories, day: { feast: string; season: string }): string | undefined {
	return stories.feasts[day.feast] ?? stories.seasons[day.season];
}
