import { HOURS, loadOffice } from '@oremus/content/office';
import { useSearchParams } from 'react-router';
import { CHOICE, LiturgicalReader } from '~/components/liturgical-reader';
import { Notice } from '~/components/notice';
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group';
import { day, picture, readBook } from '~/lib/content';
import { dateFrom, today } from '~/lib/dates';
import { cn } from '~/lib/utils';
import type { Route } from './+types/office';

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
	const url = new URL(request.url);
	const date = dateFrom(url);
	const hour = HOURS.find(item => item.id === url.searchParams.get('hour')) ?? HOURS[1];
	const entry = await day(date);
	if (!entry) throw new Response('Not found', { status: 404 });
	const [office, art] = await Promise.all([
		loadOffice(date, hour.id, readBook).catch(() => undefined),
		picture(entry.picture).catch(() => undefined)
	]);
	return { entry, hour, office, art };
}

export function HydrateFallback() {
	return <main id="main" className="min-h-[80dvh]" />;
}

export function meta({ loaderData }: Route.MetaArgs) {
	return [{ title: loaderData ? `${loaderData.hour.name} · Divine Office · Oremus` : 'Divine Office · Oremus' }];
}

export default function DivineOffice({ loaderData }: Route.ComponentProps) {
	const { entry, hour, office, art } = loaderData;
	const [, setParams] = useSearchParams();
	if (!office) return (
		<Notice title="Divine Office unavailable" text="Please reconnect and try again." to={`/?date=${entry.date}`} action="Back to the day" />
	);
	function chooseHour(value: string) {
		setParams(next => {
			if (entry.date !== today()) next.set('date', entry.date);
			next.set('hour', value);
			next.delete('section');
			return next;
		}, { replace: true, preventScrollReset: true });
	}
	return (
		<LiturgicalReader book="Office" day={entry} art={art} parts={office.parts} heading={
			<div>
				<p className="text-sm text-rubric lg:text-base">Divine Office · Roman calendar</p>
				<h2 className="font-heading text-[2.125rem] leading-tight">{hour.name} · {hour.when}</h2>
				<p lang="la" className="text-muted-foreground italic">{office.title}{office.rank && ` · ${office.rank}`}</p>
			</div>
		}>
			<ToggleGroup aria-label="Hour" className="grid w-full grid-cols-4" value={[hour.id]} onValueChange={values => values[0] && chooseHour(values[0])} variant="outline" spacing={1}>
				{HOURS.map(item => (
					<ToggleGroupItem key={item.id} value={item.id} className={cn(CHOICE, 'h-11 min-w-0 px-0 text-sm sm:text-base')}>
						{item.name}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
		</LiturgicalReader>
	);
}
