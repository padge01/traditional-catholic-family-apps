import type { Day } from '@oremus/content/schema';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router';
import { PixelIcon } from '~/components/pixel-icon';
import { Button, buttonVariants } from '~/components/ui/button';
import { FIRST_MONTH, LAST_MONTH, calendarHref, classShort, firstWeekday, highlights, monthFrom, monthLong, monthName, monthShort, shiftMonth, type Month } from '~/lib/calendar';
import { monthDays } from '~/lib/content';
import { long, today } from '~/lib/dates';
import { COLORS, RANKS, feastName } from '~/lib/liturgy';
import { cn } from '~/lib/utils';
import type { Route } from './+types/calendar';

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
	const { month, selected, dated } = monthFrom(new URL(request.url));
	const days = await monthDays(month);
	if (days.length === 0) throw new Response('Not found', { status: 404 });
	return { month, selected, dated, days };
}

export function HydrateFallback() {
	return <main id="main" className="min-h-[80dvh]" />;
}

export function meta({ loaderData }: Route.MetaArgs) {
	return [{ title: loaderData ? `Calendar: ${monthName(loaderData.month)} · Oremus` : 'Calendar · Oremus' }];
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** The computer's grid puts the month's first day under its weekday; the days after it follow on. */
const START = ['wide:col-start-1', 'wide:col-start-2', 'wide:col-start-3', 'wide:col-start-4', 'wide:col-start-5', 'wide:col-start-6', 'wide:col-start-7'];

/** A day's own page: today's needs no date in the address. */
const dayHref = (date: string) => (date === today() ? '/' : `/?date=${date}`);
const weekdayShort = (date: string) => format(parseISO(date), 'EEE');
const dayNumber = (date: string) => String(Number(date.slice(8)));

/** The liturgical colour: its swatch, always with its name. */
function Colour({ color }: { color: Day['color'] }) {
	return (
		<span className="inline-flex items-center gap-1.5 whitespace-nowrap">
			<span className="inline-block size-2.5 shrink-0 outline outline-1 outline-foreground/35" style={{ background: `var(--${color})` }} aria-hidden="true" />
			{COLORS[color]}
		</span>
	);
}

/** A holy day of obligation (its cross and its name), and fasting (the fish and its name). */
function Observances({ day }: { day: Day }) {
	return (
		<>
			{day.holyDay && <span className="whitespace-nowrap text-rubric">✠ Holy day</span>}
			{(day.fast || day.abstinence) && (
				<span className="inline-flex items-center gap-1.5">
					<PixelIcon name="fish" />
					{day.fast && day.abstinence ? 'Fast & Abstinence' : day.fast ? 'Fast' : 'Abstinence'}
				</span>
			)}
		</>
	);
}

/** The month between the months before and after; at the calendar's ends, an arrow that cannot be pressed. */
function MonthNav({ month, keep }: { month: Month; keep?: string }) {
	const now = today().slice(0, 7);
	const look = 'h-11 shrink-0 gap-2 px-3 text-base text-foreground';
	const arrow = (to: Month, which: 'Previous' | 'Next', ok: boolean) => {
		const icon = <PixelIcon name={which === 'Previous' ? 'left' : 'right'} />;
		const label = (
			<>
				<span className="wide:hidden">{monthShort(to)}</span>
				<span className="hidden wide:inline">{monthLong(to)}</span>
			</>
		);
		const inner = which === 'Previous' ? [icon, label] : [label, icon];
		return ok ? (
			<Link to={calendarHref(to, keep)} className={cn(buttonVariants({ variant: 'outline' }), look)}>
				<span className="sr-only">{which} month, </span>
				{inner[0]}
				{inner[1]}
				<span className="sr-only"> {to.slice(0, 4)}</span>
			</Link>
		) : (
			<Button variant="outline" className={look} aria-label={`${which} month`} disabled>
				{icon}
			</Button>
		);
	};
	return (
		<div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
			{arrow(shiftMonth(month, -1), 'Previous', month > FIRST_MONTH)}
			<div className="flex flex-col items-center gap-1 text-center">
				<h2 id="month-heading" className="font-heading text-[2.25rem] leading-none text-balance wide:text-[3rem]">
					{monthName(month)}
				</h2>
				{/* One height whichever month is shown, so the page below never moves: the way back, or the words that say it is this month. */}
				<div className="flex h-9 items-center">
					{month === now ? (
						<span className="text-sm text-muted-foreground">This month</span>
					) : (
						<Link to="/calendar" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'text-foreground')}>
							Today
						</Link>
					)}
				</div>
			</div>
			{arrow(shiftMonth(month, 1), 'Next', month < LAST_MONTH)}
		</div>
	);
}

/** The month's great days, each a press away from its place in the calendar below. */
function Highlights({ days }: { days: Day[] }) {
	const { holy, first, fast } = highlights(days);
	const groups = [
		{ label: 'Holy days of obligation', mark: <span aria-hidden="true">✠</span>, days: holy },
		{ label: 'First-class days', mark: null, days: first },
		{ label: 'Fast days', mark: <PixelIcon name="fish" />, days: fast }
	];
	return (
		<section aria-label="The month's great days" className="grid gap-x-6 gap-y-4 border-t pt-4 wide:grid-cols-3 wide:border-b wide:pb-4">
			{groups.map((g) => (
				<div key={g.label} className="flex flex-col gap-2">
					<h3 className="flex items-center gap-2 text-sm text-rubric wide:text-base">
						{g.mark}
						{g.label}
					</h3>
					{g.days.length ? (
						<ul className="flex flex-col gap-1.5">
							{g.days.map((d) => (
								<li key={d.date}>
									<Link
										to={`/calendar?date=${d.date}#day-${d.date}`}
										className={cn(buttonVariants({ variant: 'outline' }), 'h-auto min-h-11 w-full justify-start gap-3 py-2 text-left whitespace-normal text-foreground')}
									>
										<span className="w-12 shrink-0 text-sm text-muted-foreground">
											{weekdayShort(d.date)} {dayNumber(d.date)}
										</span>
										<span className="min-w-0 font-heading text-[1.125rem] leading-tight wrap-break-word">{feastName(d)}</span>
									</Link>
								</li>
							))}
						</ul>
					) : (
						<p className="text-sm text-muted-foreground">None this month</p>
					)}
				</div>
			))}
		</section>
	);
}

/**
 * One day: on a phone a row of the month's list, on a computer a square of the grid. The chosen day has a heavier border
 * and its number reversed out of a block, never colour alone; today says so in words.
 */
function DayCell({ day, chosen }: { day: Day; chosen: boolean }) {
	const isToday = day.date === today();
	return (
		<Link
			id={`day-${day.date}`}
			to={dayHref(day.date)}
			aria-current={chosen ? 'date' : undefined}
			className={cn(
				'group grid min-h-16 grid-cols-[3.25rem_minmax(0,1fr)] gap-x-3 border-b px-1 py-3 outline-offset-0 hover:bg-muted',
				'wide:flex wide:h-full wide:min-h-36 wide:flex-col wide:gap-2 wide:rounded-md wide:border wide:bg-card wide:p-2.5',
				chosen && 'rounded-md border-2 border-rubric wide:border-2 wide:border-rubric'
			)}
		>
			<span className="sr-only">{long(day.date)}</span>
			<span aria-hidden="true" className="flex flex-col items-center gap-1 wide:flex-row wide:justify-between">
				<span className="text-sm text-muted-foreground wide:hidden">{weekdayShort(day.date)}</span>
				<span className={cn('min-w-8 px-1 text-center text-[1.375rem] leading-tight wide:min-w-7 wide:text-[1.125rem]', chosen && 'rounded-sm bg-primary text-primary-foreground')}>
					{dayNumber(day.date)}
				</span>
				{isToday && <span className="text-xs text-rubric wide:text-sm">Today</span>}
			</span>
			{isToday && <span className="sr-only">Today</span>}
			<span className="flex min-w-0 flex-col gap-1.5 wide:flex-1">
				<span className="font-heading text-[1.25rem] leading-tight wrap-break-word group-hover:text-rubric wide:text-[1.125rem]">{feastName(day)}</span>
				<span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground wide:mt-auto wide:gap-x-2">
					<Colour color={day.color} />
					<span className="whitespace-nowrap">
						<span className="wide:hidden">{RANKS[day.rank]}</span>
						<span className="hidden wide:inline">{classShort(day.rank)}</span>
					</span>
					<Observances day={day} />
				</span>
			</span>
		</Link>
	);
}

/** The days of the month: a list, day after day, on a phone; on a computer a grid of weeks, Sunday to Saturday. */
function MonthDays({ month, days, selected }: { month: Month; days: Day[]; selected: string }) {
	return (
		<section aria-labelledby="month-heading" className="flex flex-col gap-2">
			<div aria-hidden="true" className="hidden grid-cols-7 gap-1.5 text-center text-sm text-muted-foreground wide:grid">
				{WEEKDAYS.map((w) => (
					<span key={w}>{w}</span>
				))}
			</div>
			<ol className="flex flex-col border-t wide:grid wide:grid-cols-7 wide:gap-1.5 wide:border-t-0">
				{days.map((d, i) => (
					<li key={d.date} className={cn(i === 0 && START[firstWeekday(month)])}>
						<DayCell day={d} chosen={d.date === selected} />
					</li>
				))}
			</ol>
		</section>
	);
}

export default function Calendar({ loaderData }: Route.ComponentProps) {
	const { month, selected, dated, days } = loaderData;
	return (
		<main id="main" className="mx-auto flex max-w-[40rem] flex-col gap-6 px-4 pt-6 pb-16 sm:px-6 wide:max-w-6xl wide:pt-8">
			<MonthNav month={month} keep={dated ? selected : undefined} />
			<p className="text-center text-muted-foreground">
				US holy days of obligation · SSPX fasting and abstinence.{' '}
				<Link className="underline underline-offset-4" to={dated ? `/about?date=${selected}` : '/about'} state={{ from: '/calendar' }}>About this calendar</Link>
			</p>
			<Highlights days={days} />
			<MonthDays month={month} days={days} selected={selected} />
		</main>
	);
}
