import * as v from 'valibot';
import { Pictures, type Day } from './schema.ts';

const Selections = v.record(v.string(), v.record(v.string(), v.pipe(v.array(v.string()), v.nonEmpty())));
export const DayPictures = v.object({
	pictures: Pictures,
	days: v.record(v.string(), v.tuple([v.string(), v.number()])),
	repeats: Selections,
	standIns: Selections,
	seasonal: Selections
});

type Occasion = Pick<Day, 'date' | 'feast' | 'title' | 'kind' | 'season'>;

export function pictureOf(choices: v.InferOutput<typeof DayPictures>, day: Occasion): string | undefined {
	const dated = choices.days[day.date];
	if (dated) return dated[0];
	if (day.date < '2029-01-01' || day.date > '2040-12-31') return undefined;
	const season = `${day.kind}:${day.season}`;
	const group = day.kind === 'festum' ? day.kind : season;
	const name = day.title ? `${day.feast} — ${day.title}` : day.feast;
	const ids = choices.repeats[group]?.[name] ?? choices.standIns[group]?.[name] ?? choices.seasonal[season]?.[name];
	if (!ids) return undefined;
	return ids[(Date.parse(day.date) / 86_400_000) % ids.length];
}
