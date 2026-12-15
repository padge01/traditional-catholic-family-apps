import { JESSE_TREE, jesseDayForDate, type JesseDay } from '@oremus/content/jesse-tree';
import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Artwork } from '~/components/artwork';
import { Initial } from '~/components/missal-text';
import { PixelIcon } from '~/components/pixel-icon';
import { Button, buttonVariants } from '~/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '~/components/ui/dialog';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '~/components/ui/sheet';
import { dateFrom, today } from '~/lib/dates';
import { cn } from '~/lib/utils';
import type { Route } from './+types/jesse-tree';

/** The day asked for in the address (?day=1 to 25), else the date's own Jesse Tree day, else the first. */
function dayFrom(url: URL, date: string): { day: number; ownDay: number } {
	const ownDay = jesseDayForDate(date) ?? 1;
	const asked = url.searchParams.get('day');
	const n = asked && /^\d{1,2}$/.test(asked) ? Number(asked) : NaN;
	return { day: n >= 1 && n <= 25 ? n : ownDay, ownDay };
}

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
	const url = new URL(request.url);
	const date = dateFrom(url);
	return { date, ...dayFrom(url, date) };
}

export function HydrateFallback() {
	return <main id="main" className="min-h-[80dvh]" />;
}

export function meta({ loaderData }: Route.MetaArgs) {
	return [{ title: loaderData ? `${JESSE_TREE[loaderData.day - 1].title} · The Jesse Tree · Oremus` : 'The Jesse Tree · Oremus' }];
}

const paintingSrc = (d: JesseDay) => `${import.meta.env.BASE_URL}media/jesse-tree/${d.art}`;

// ——— The painting ———

/**
 * The day's painting in the gilded frame of the day's picture, sized to the room it is given (--frame-h) and holding its
 * shape before it loads. Pressing it opens the painting as large as the screen allows, with what to look for beside it.
 */
function Painting({ entry, className, lazy = true, caption = true }: { entry: JesseDay; className?: string; lazy?: boolean; caption?: boolean }) {
	const [open, setOpen] = useState(false);
	const src = paintingSrc(entry);
	return (
		<figure
			style={{ '--ratio': entry.w / entry.h } as React.CSSProperties}
			className={cn('mx-auto flex w-[min(100%,calc(var(--frame-h)*var(--ratio)_+_1rem_+_6px))] flex-col gap-2', className)}
		>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogTrigger
					render={<button type="button" className="block w-full cursor-zoom-in border-[3px] border-double border-gold bg-card p-2 shadow-[3px_3px_0_var(--border)]" />}
					aria-label={`${entry.title}: see it full screen`}
				>
					<Artwork src={src} alt={entry.title} width={entry.w} height={entry.h} loading={lazy ? 'lazy' : 'eager'} className="block h-auto w-full" />
				</DialogTrigger>
				{/* As the day's picture opens on Today: always in the evening colours, beside its notes on a wide screen and above
				    them on a phone, where the whole view scrolls. Tapping the dark closes it. */}
				<DialogContent
					showCloseButton={false}
					onClick={(e) => (e.target as HTMLElement).dataset.backdrop !== undefined && setOpen(false)}
					data-backdrop=""
					className="dark inset-0 block h-dvh w-screen max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none bg-black p-0 text-foreground ring-0 sm:max-w-none"
				>
					<div data-backdrop="" className="flex min-h-full flex-col items-center gap-6 px-4 pt-14 pb-10 md:flex-row md:justify-center md:gap-10 md:p-10">
						<Artwork
							src={src}
							alt={entry.title}
							width={entry.w}
							height={entry.h}
							className="max-h-[62dvh] w-auto max-w-full object-contain md:max-h-[calc(100dvh-5rem)] md:max-w-[calc(100%-26rem)]"
						/>
						<div className="flex w-full max-w-[60ch] flex-col gap-3 md:w-96 md:shrink-0">
							<p className="text-sm text-rubric">Jesse Tree · Day {entry.day}</p>
							<DialogTitle className="font-heading text-[1.875rem] leading-[1.05] font-normal text-balance">{entry.title}</DialogTitle>
							<p className="text-[0.9375rem] leading-snug text-muted-foreground">{entry.artCredit}</p>
							<p className="border-y py-3 text-[1.0625rem] leading-relaxed">
								<span className="text-rubric">Look closely: </span>
								{entry.lookFor}
							</p>
						</div>
					</div>
					<DialogClose render={<Button variant="ghost" className="absolute top-2 right-2 size-11 p-0 hover:bg-white/10" aria-label="Close" />}>
						<PixelIcon name="close" />
					</DialogClose>
				</DialogContent>
			</Dialog>
			{caption && <figcaption className="text-sm text-muted-foreground">{entry.artCredit}</figcaption>}
		</figure>
	);
}

// ——— The 25 days ———

type IndexProps = { active: number; onSelect: (day: number) => void };

/** One day of the tree: the day being read carries an arrow and darker ink, never colour alone. */
function DayRow({ entry, active, onSelect, roomy = false }: { entry: JesseDay; roomy?: boolean } & IndexProps) {
	const here = entry.day === active;
	return (
		<li className="break-inside-avoid">
			<button
				type="button"
				onClick={() => onSelect(entry.day)}
				aria-current={here ? 'step' : undefined}
				title={roomy ? undefined : entry.title}
				className={cn(
					'flex w-full items-center gap-2 text-left hover:text-rubric hover:underline hover:decoration-dotted hover:underline-offset-4',
					roomy ? 'min-h-11 border-b text-lg' : 'py-px text-sm leading-snug',
					here ? 'text-foreground' : 'text-muted-foreground'
				)}
			>
				<span className="flex w-3 shrink-0 justify-center">{here && <PixelIcon name="right" scale={1} />}</span>
				<span className="w-5 shrink-0 text-right tabular-nums">{entry.day}</span>
				<span className={cn('min-w-0', !roomy && 'truncate')}>{entry.title}</span>
			</button>
		</li>
	);
}

/** Under the painting on a computer screen tall enough: all 25 days, in two columns. */
function AllDays({ active, onSelect }: IndexProps) {
	return (
		<nav aria-label="All 25 days" className="hidden flex-col gap-1 tall:flex">
			<p className="pl-5 text-sm text-rubric">All 25 days</p>
			<ol className="columns-2 gap-x-6">
				{JESSE_TREE.map((e) => (
					<DayRow key={e.day} entry={e} active={active} onSelect={onSelect} />
				))}
			</ol>
		</nav>
	);
}

/** On a phone or a short computer screen: the day in one button, which opens all 25 in a sheet with rows comfortable to tap. */
function DaySheet({ active, onSelect }: IndexProps) {
	const [open, setOpen] = useState(false);
	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger render={<Button type="button" variant="outline" className="h-11 w-full justify-between px-3.5 text-base text-foreground tall:hidden" />}>
				<span className="flex min-w-0 items-center gap-2">
					<span className="shrink-0 text-sm text-rubric tabular-nums">Day {active} of 25</span>
					<span className="truncate">{JESSE_TREE[active - 1].title}</span>
				</span>
				<PixelIcon name="down" scale={1} className="shrink-0 text-muted-foreground" />
			</SheetTrigger>
			<SheetContent side="right" showCloseButton={false} className="w-80 max-w-[86vw] gap-0 overflow-y-auto border-l-[3px] border-double border-gold bg-card">
				<div className="flex items-center justify-between py-1 pr-1 pl-6">
					<SheetTitle className="font-heading text-[1.625rem] font-normal text-rubric">The Jesse Tree</SheetTitle>
					<Button variant="ghost" className="size-11 p-0" aria-label="Close" onClick={() => setOpen(false)}>
						<PixelIcon name="close" />
					</Button>
				</div>
				<nav aria-label="All 25 days" className="px-6 pt-2 pb-8">
					<ol className="flex flex-col">
						{JESSE_TREE.map((e) => (
							<DayRow
								key={e.day}
								entry={e}
								active={active}
								roomy
								onSelect={(n) => {
									onSelect(n);
									setOpen(false);
								}}
							/>
						))}
					</ol>
				</nav>
			</SheetContent>
		</Sheet>
	);
}

// ——— The page ———

export default function JesseTree({ loaderData }: Route.ComponentProps) {
	const { date, day: active, ownDay } = loaderData;
	const [, setParams] = useSearchParams();
	const topRef = useRef<HTMLDivElement>(null);
	const entry = JESSE_TREE[active - 1];
	const prev = active > 1 ? JESSE_TREE[active - 2] : null;
	const next = active < 25 ? JESSE_TREE[active] : null;
	const backToDay = date === today() ? '/' : `/?date=${date}`;

	const goToDay = (n: number) => {
		setParams(
			(p) => {
				// The date's own day needs no ?day= in the address.
				if (n === ownDay) p.delete('day');
				else p.set('day', String(n));
				return p;
			},
			{ replace: true, preventScrollReset: true }
		);
		// Bring the new day's top into view if the reader had scrolled down (the scroll stops below the header).
		requestAnimationFrame(() => {
			const el = topRef.current;
			const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0;
			if (el && el.getBoundingClientRect().top < headerH) el.scrollIntoView({ block: 'start' });
		});
	};

	return (
		<main id="main" className="mx-auto grid max-w-[40rem] gap-x-14 px-4 pt-6 pb-20 sm:px-6 wide:max-w-6xl wide:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] wide:py-0">
			{/* Held still on a computer: the day's painting, and under it all 25 days when the screen is tall enough. */}
			<div className="hidden wide:sticky wide:top-(--header-h) wide:flex wide:h-[calc(100dvh-var(--header-h))] wide:flex-col wide:gap-5 wide:py-5">
				<div className="flex min-h-0 flex-1 items-center [container-type:size]">
					<Painting key={entry.art} entry={entry} lazy={false} caption={false} className="[--frame-h:calc(100cqh-1.5rem)]" />
				</div>
				<AllDays active={active} onSelect={goToDay} />
			</div>

			<div ref={topRef} className="flex min-w-0 max-w-[64ch] flex-col gap-6 text-[1.125rem] leading-relaxed wide:col-start-2 wide:py-8">
				<header className="flex flex-col gap-4">
					<div>
						<p className="text-sm text-rubric lg:text-base">The Jesse Tree · December {entry.day}</p>
						<h2 className="font-heading text-[2.125rem] leading-tight text-balance">{entry.title}</h2>
					</div>
					<DaySheet active={active} onSelect={goToDay} />
				</header>

				<section key={entry.day} aria-labelledby="day-title" className="flex flex-col gap-5 border-t pt-6">
					<h3 id="day-title" className="sr-only">
						Day {entry.day}: {entry.title}
					</h3>
					<Painting key={entry.art} entry={entry} className="[--frame-h:52dvh] wide:hidden" />
					<div className="flex flex-col gap-1">
						<p className="flex flex-wrap gap-x-3 text-base">
							<span>
								<span className="text-rubric">Symbol: </span>
								{entry.symbol}
							</span>
							<span className="text-rubric">{entry.scripture}</span>
						</p>
						<blockquote className="text-muted-foreground italic">{entry.verse}</blockquote>
					</div>
					<p className="flow-root text-[1.1875rem] leading-[1.7] text-pretty">
						<Initial text={entry.story} />
					</p>
					<p className="border-t pt-3 text-[1.0625rem] leading-relaxed">
						<span className="text-rubric">Look closely: </span>
						{entry.lookFor}
					</p>
					{/* On a computer the painting stands alone in its column, so who made it is told here. */}
					<p className="-mt-2 hidden text-base text-muted-foreground wide:block">{entry.artCredit}</p>
				</section>

				{/* Steady Previous / Next at the foot of each day. */}
				<nav aria-label="Step through the Jesse Tree" className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
					{prev ? (
						<Button type="button" variant="outline" size="lg" onClick={() => goToDay(prev.day)} aria-label={`Previous: Day ${prev.day}, ${prev.title}`} className="h-11 max-w-full min-w-0 gap-2 px-3.5 text-base text-foreground">
							<PixelIcon name="left" scale={1} className="shrink-0" />
							<span className="truncate">Day {prev.day}</span>
						</Button>
					) : (
						<Link to={backToDay} className="text-base text-muted-foreground underline decoration-dotted underline-offset-4 hover:text-rubric">
							Back to the day
						</Link>
					)}
					{next ? (
						<Button type="button" variant="default" size="lg" onClick={() => goToDay(next.day)} className="ml-auto h-11 max-w-full min-w-0 gap-2 px-3.5 text-base">
							<span className="truncate">
								Next: Day {next.day} · {next.title}
							</span>
							<PixelIcon name="right" scale={1} className="shrink-0" />
						</Button>
					) : (
						<Link to={backToDay} className={cn(buttonVariants({ size: 'lg' }), 'ml-auto h-11 px-4 text-base')}>
							Back to the day
						</Link>
					)}
				</nav>
				{prev && next && (
					<Link to={backToDay} className="-mt-2 w-fit text-base text-muted-foreground underline decoration-dotted underline-offset-4 hover:text-rubric">
						Back to the day
					</Link>
				)}
			</div>
		</main>
	);
}
