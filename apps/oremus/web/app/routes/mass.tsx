import { loadFullMass } from '@oremus/content/full-mass';
import { useSearchParams } from 'react-router';
import { CHOICE, LiturgicalReader } from '~/components/liturgical-reader';
import { Notice } from '~/components/notice';
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group';
import { day, mass, picture, readBook } from '~/lib/content';
import { dateFrom, today } from '~/lib/dates';
import { feastName } from '~/lib/liturgy';
import { chosen, mainMassIndex, massName, massParts } from '~/lib/mass';
import type { Route } from './+types/mass';

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
	const url = new URL(request.url);
	const date = dateFrom(url);
	const full = url.searchParams.get('view') === 'full';
	const d = await day(date);
	if (!d) throw new Response('Not found', { status: 404 });
	const text = full && d.mass ? loadFullMass(date, readBook) : mass(d.mass);
	const [result, art] = await Promise.all([text.catch(() => undefined), picture(d.picture).catch(() => undefined)]);
	return { date, day: d, mass: result, art, full };
}

export function HydrateFallback() {
	return <main id="main" className="min-h-[80dvh]" />;
}

export function meta({ loaderData }: Route.MetaArgs) {
	return [{ title: loaderData ? `The Mass: ${feastName(loaderData.day)} · Oremus` : 'The Mass · Oremus' }];
}

export default function MassOfTheDay({ loaderData }: Route.ComponentProps) {
	const { date, day: d, mass: m, art, full } = loaderData;
	const [params, setParams] = useSearchParams();
	const backToDay = date === today() ? '/' : `/?date=${date}`;

	if (!m && d.mass && full)
		return <Notice title="Full Mass unavailable" text="Please reconnect and try again." to={`/mass?date=${date}`} action="Read the propers" />;

	if (!m && d.mass)
		return <Notice title="Mass propers unavailable" text="Please reconnect and try again. The story and prayers are still available." to={backToDay} action="Back to the day" />;

	if (!m)
		return (
			<Notice
				title="Not in Oremus yet"
				text="The missal Oremus reads gives this day another feast’s Mass, so the day’s own Mass is left out until it has been checked."
				to={backToDay}
				action="Back to the day"
			/>
		);

	const massIndex = chosen(params.get('mass'), m.masses.length, mainMassIndex(m));
	const parts = massParts(m.masses[massIndex].parts);
	const active = chosen(params.get('part'), parts.length, 0);
	const part = parts[active];

	/** Another of the day's Masses, at the same part where it has one (Christmas's three keep the same order). */
	const chooseMass = (i: number) => {
		const same = massParts(m.masses[i].parts).findIndex((p) => p.title === part.title);
		setParams(
			(p) => {
				if (date !== today()) p.set('date', date);
				if (i === mainMassIndex(m)) p.delete('mass');
				else p.set('mass', String(i + 1));
				if (same > 0) p.set('part', String(same + 1));
				else p.delete('part');
				return p;
			},
			{ replace: true, preventScrollReset: true }
		);
	};

	function chooseView(view: string) {
		setParams((next) => {
			if (date !== today()) next.set('date', date);
			if (view === 'full') next.set('view', view);
			else next.delete('view');
			next.delete('part');
			return next;
		}, { replace: true, preventScrollReset: true });
	}

	return (
		<LiturgicalReader book="Mass" day={d} art={art} parts={parts} heading={
			<div>
				<p className="text-sm text-rubric lg:text-base">{full ? 'Full Mass' : 'Mass propers'}</p>
				<h2 className="font-heading text-[2.125rem] leading-tight text-balance">{feastName(d)}</h2>
				{m.masses.length === 1 && (
					<p lang="la" className="text-muted-foreground italic">
						{m.title}
					</p>
				)}
			</div>
		}>
			<ToggleGroup aria-label="Mass text" value={[full ? 'full' : 'propers']} onValueChange={values => values[0] && chooseView(values[0])} variant="outline" spacing={0}>
				<ToggleGroupItem value="propers" className={CHOICE}>Propers</ToggleGroupItem>
				<ToggleGroupItem value="full" className={CHOICE}>Full Mass</ToggleGroupItem>
			</ToggleGroup>
			{m.masses.length > 1 && (
				<ToggleGroup aria-label="Which Mass" value={[String(massIndex)]} onValueChange={(v) => v[0] && chooseMass(Number(v[0]))} variant="outline" spacing={0}>
					{m.masses.map((x, i) => (
						<ToggleGroupItem key={i} value={String(i)} className={CHOICE}>
							{massName(x.name)}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			)}
		</LiturgicalReader>
	);
}
