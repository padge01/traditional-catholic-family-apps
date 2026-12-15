import { JESSE_TREE, jesseDayForDate } from '@oremus/content/jesse-tree';
import { collectOf, gospelOf } from '@oremus/content/readings';
import type { Day, Picture } from '@oremus/content/schema';
import { useState } from 'react';
import { Link } from 'react-router';
import { Artwork } from '~/components/artwork';
import { Initial, MissalText } from '~/components/missal-text';
import { PixelIcon } from '~/components/pixel-icon';
import { Button, buttonVariants } from '~/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '~/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '~/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { day, mass, picture, story } from '~/lib/content';
import { dateFrom, shift, today } from '~/lib/dates';
import { cn } from '~/lib/utils';
import { COLORS, RANKS, feastName, mysteriesFor, plain, type Mysteries } from '~/lib/liturgy';
import { isBuilt } from '~/lib/sections';
import type { Route } from './+types/today';

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
	const date = dateFrom(new URL(request.url));
	const [d, next] = await Promise.all([day(date), day(shift(date, 1)).catch(() => undefined)]);
	if (!d) throw new Response('Not found', { status: 404 });
	const [art, m, tale] = await Promise.all([
		picture(d.picture).catch(() => undefined),
		mass(d.mass).catch(() => undefined),
		story(d).catch(() => undefined)
	]);
	return { date, day: d, next, art, story: tale, gospel: m && gospelOf(m), collect: m && collectOf(m) };
}

export function HydrateFallback() {
	return <main id="main" className="min-h-[80dvh]" />;
}

export function meta({ loaderData }: Route.MetaArgs) {
	return [{ title: loaderData ? `${feastName(loaderData.day)} · Oremus` : 'Oremus' }];
}

/** The day's picture in its gilded frame; pressing it opens the picture as large as the screen allows. */
function FramedPicture({ art }: { art: Picture }) {
	const [open, setOpen] = useState(false);
	const src = `${import.meta.env.BASE_URL}media/${art.file}`;
	return (
		<Dialog open={open} onOpenChange={setOpen}>
			{/* A gilded frame: a double gold rule around a vellum mount. */}
			<DialogTrigger
				render={<button type="button" className="block w-full cursor-zoom-in border-[3px] border-double border-gold bg-card p-2 shadow-[3px_3px_0_var(--border)]" />}
				aria-label={`${art.title}: see it full screen`}
			>
				<Artwork src={src} alt={art.caption || art.title} width={art.w} height={art.h} className="block h-auto w-full" />
			</DialogTrigger>
			{/* The picture with all the TV app told of it: its name, who made it and where it is kept, what it shows, and what to
			    look for. Beside the picture on a wide screen; beneath it on a phone, where the whole view scrolls. Tapping the dark
			    closes it. It always wears the evening colours. */}
			<DialogContent
				showCloseButton={false}
				onClick={(e) => (e.target as HTMLElement).dataset.backdrop !== undefined && setOpen(false)}
				data-backdrop=""
				className="dark inset-0 block h-dvh w-screen max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none bg-black p-0 text-foreground ring-0 sm:max-w-none"
			>
				<div data-backdrop="" className="flex min-h-full flex-col items-center gap-6 px-4 pt-14 pb-10 md:flex-row md:justify-center md:gap-10 md:p-10">
					<Artwork
						src={src}
						alt={art.caption || art.title}
						width={art.w}
						height={art.h}
						className="max-h-[62dvh] w-auto max-w-full object-contain md:max-h-[calc(100dvh-5rem)] md:max-w-[calc(100%-26rem)]"
					/>
					<div className="flex w-full max-w-[60ch] flex-col gap-3 md:w-96 md:shrink-0">
						<DialogTitle className="font-heading text-[1.875rem] leading-[1.05] font-normal text-balance">{art.title}</DialogTitle>
						{(art.by || art.kept) && (
							<p className="text-[0.9375rem] leading-snug text-muted-foreground">
								{art.by}
								{art.kept && <em className="block">{art.kept}</em>}
							</p>
						)}
						{art.caption && <p className="text-[1.0625rem] leading-relaxed">{art.caption}</p>}
						{art.note && (
							<p className="border-y py-3 text-[1.0625rem] leading-relaxed">
								<span className="text-rubric">Look closely: </span>
								{art.note}
							</p>
						)}
					</div>
				</div>
				<DialogClose render={<Button variant="ghost" className="absolute top-2 right-2 size-11 p-0 hover:bg-white/10" aria-label="Close" />}>
					<PixelIcon name="close" />
				</DialogClose>
			</DialogContent>
		</Dialog>
	);
}

/** One quiet line under a hairline: a label in rubric and what it names. */
function Line({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<div className="flex flex-col gap-0.5 border-t py-3 sm:flex-row sm:items-baseline sm:gap-4">
			<dt className="w-32 shrink-0 text-sm text-rubric lg:text-base">{label}</dt>
			<dd className="min-w-0">{children}</dd>
		</div>
	);
}

/** A choice of what to read, drawn as the Rosary's choice of mysteries is: joined buttons, the chosen one filled in. */
const TAB =
	'h-10 flex-none rounded-none border-0 px-4 text-base font-normal text-muted-foreground first:rounded-l-[5px] last:rounded-r-[5px] data-active:bg-primary data-active:text-primary-foreground dark:text-muted-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground';

export default function Today({ loaderData }: Route.ComponentProps) {
	const { date, day: d, next, art, story, gospel, collect } = loaderData;
	const mysteries = mysteriesFor(date, d.season);

	return (
		<main id="main" className={cn('mx-auto grid max-w-[40rem] gap-x-14 gap-y-8 px-4 pt-6 pb-[calc(4rem+var(--spacing-rail))] sm:px-6 wide:pt-0 wide:pb-[calc(var(--spacing-rail)+3px)]', art && 'wide:max-w-6xl wide:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]')}>
			{/* On a computer the picture holds still, centred between the header and the rail, while the reading beside it
			    scrolls. Its column is exactly that space, kept in place (sticky) all the way down. */}
			{art && (
				<div className="wide:sticky wide:top-(--header-h) wide:flex wide:h-[calc(100dvh-var(--header-h)-var(--spacing-rail)-3px)] wide:flex-col wide:justify-center">
					{/* The frame fits the picture, tall or wide, and takes its shape before the picture arrives, so nothing moves when
					    it loads: as wide as the column allows, or the tallest the screen allows (--frame-h) times the picture's shape,
					    plus the frame (its mount and double rule: 1rem + 6px). On a phone the caption keeps to the frame's width. On a
					    computer a tall picture's frame is narrow, so the caption keeps at least 22rem: the name and the maker then take two
					    lines each at most (three, for two of the 217 pictures), and that, the frame and some air are the 10.5rem kept
					    free of the picture. e2e/today.spec.ts checks the picture and caption stay clear of the header and the rail. */}
					<figure
						style={{ '--ratio': art.w / art.h } as React.CSSProperties}
						className="mx-auto flex w-(--frame-w) flex-col gap-3 [--frame-h:70dvh] [--frame-w:min(100%,calc(var(--frame-h)*var(--ratio)_+_1rem_+_6px))] wide:w-[max(min(100%,22rem),var(--frame-w))] wide:[--frame-h:calc(100dvh-var(--header-h)-var(--spacing-rail)-10.5rem)]"
					>
						<div className="mx-auto w-(--frame-w)">
							<FramedPicture art={art} />
						</div>
						<figcaption className="flex items-start justify-between gap-3">
							<div className="min-w-0">
								<p className="font-heading text-[1.375rem] leading-tight">{art.title}</p>
								<p className="text-sm text-muted-foreground wide:text-base">{art.by}</p>
							</div>
							{(art.caption || art.kept) && (
								<Popover>
									<PopoverTrigger render={<Button variant="outline" size="sm" className="h-9 shrink-0 px-3 text-foreground" />}>About</PopoverTrigger>
									<PopoverContent align="end" className="w-80 text-[0.9375rem] leading-relaxed">
										<p>{art.caption}</p>
										{art.kept && <p className="mt-2 text-muted-foreground">{art.kept}</p>}
									</PopoverContent>
								</Popover>
							)}
						</figcaption>
					</figure>
				</div>
			)}

			<div className="flex min-w-0 max-w-[64ch] flex-col gap-6 wide:pt-10">
				{d.title && <p className="-mb-2 font-heading text-[1.375rem] leading-tight text-muted-foreground">{d.title}</p>}
				<JesseTreeLink date={date} />
				{/* The day opens on the children's story and what to look for in the picture; the Gospel and Collect of the day's
				    Mass are one press away. The two look like the Rosary's choice of mysteries: the one being read is filled in. */}
				<Tabs defaultValue="story" className="gap-6">
					<TabsList aria-label="What to read" className="gap-0 rounded-md border bg-transparent p-0 shadow-xs group-data-horizontal/tabs:h-auto">
						{[
							['story', 'Story'],
							['gospel', 'Gospel']
						].map(([value, label]) => (
							<TabsTrigger key={value} value={value} className={TAB}>
								{label}
							</TabsTrigger>
						))}
					</TabsList>
					<TabsContent value="story" className="flex flex-col gap-6 text-base">
						{!story && <p>The story could not be loaded. Please reconnect and try again.</p>}
						{story && (
							<p className="flow-root text-[1.1875rem] leading-[1.7] text-pretty">
								<Initial text={story} />
							</p>
						)}
						{/* A rule above only: the commemorations below bring their own, and two rules would stand together. */}
						{art?.note && (
							<p className="border-t pt-3 text-[1.0625rem] leading-relaxed">
								<span className="text-rubric">Look closely: </span>
								{art.note}
							</p>
						)}
					</TabsContent>
					<TabsContent value="gospel" className="flex flex-col gap-6 text-base">
						{gospel ? (
							<section aria-label="The Gospel of the day's Mass" className="flex flex-col gap-2">
								{/* Set apart by space, not a point, so a wrapped reference never starts its line with a stray dot. */}
								<p className="flex flex-wrap gap-x-3 text-sm lg:text-base">
									<span className="text-rubric">{gospel.announce}</span>
									<span className="whitespace-nowrap text-muted-foreground">{gospel.reference}</span>
								</p>
								<MissalText lines={gospel.lines} initial className="text-[1.1875rem] leading-[1.7] text-pretty" />
							</section>
						) : (
							<p className="text-muted-foreground">{d.mass ? 'The readings could not be loaded. Please reconnect and try again.' : 'The Mass of this feast is not in Oremus yet.'}</p>
						)}
						{collect && (
							<section aria-label="The Collect, the day's prayer" className="flex flex-col gap-2">
								<p className="text-sm text-rubric lg:text-base">The Collect of the day</p>
								<MissalText lines={collect} className="text-[1.0625rem] leading-relaxed" />
							</section>
						)}
						{gospel && isBuilt('mass') && (
							<Link to={date === today() ? '/mass' : `/mass?date=${date}`} className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-fit gap-2 px-4 text-base text-foreground')}>
								Read the Mass propers
								<PixelIcon name="right" scale={1} />
							</Link>
						)}
					</TabsContent>
				</Tabs>

				{d.commemorations.length > 0 && (
					<dl className="mt-2 border-b">
						<Line label="Commemorated">{d.commemorations.map(plain).join(' · ')}</Line>
					</dl>
				)}
			</div>
			<BottomRail date={date} next={next} mysteries={mysteries} />
		</main>
	);
}

/** From December 1 to 25, the day's Jesse Tree: its number and title, one press away. */
function JesseTreeLink({ date }: { date: string }) {
	const n = jesseDayForDate(date);
	if (n === null) return null;
	return (
		<Link
			to={date === today() ? '/jesse-tree' : `/jesse-tree?date=${date}`}
			className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-fit max-w-full justify-start gap-2.5 px-3.5 text-base text-foreground')}
		>
			<PixelIcon name="tree" className="shrink-0 text-rubric" />
			<span className="truncate">
				<span className="text-rubric">Jesse Tree · Day {n}: </span>
				{JESSE_TREE[n - 1].title}
			</span>
			<PixelIcon name="right" scale={1} className="shrink-0" />
		</Link>
	);
}

/**
 * Kept at the foot of the screen under a gold rule like the header's: the Rosary of the day, and tomorrow's feast (its
 * colour named, never only shown). On a phone the button says only "Rosary", so both fit. The page's padding at its end
 * is the rail's height and more, so the page can always scroll clear of it (e2e/today.spec.ts).
 */
function BottomRail({ date, next, mysteries }: { date: string; next: Day | undefined; mysteries: Mysteries }) {
	return (
		<nav aria-label={isBuilt('rosary') ? 'Rosary and tomorrow' : 'Tomorrow'} className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-double border-gold bg-paper">
			<div className="mx-auto flex h-rail max-w-6xl items-center gap-3 px-4 sm:px-6">
				{/* The day's Rosary appears here once the Rosary page is built; until then nothing leads to a page still being made. */}
				{isBuilt('rosary') && (
					<Link to={`/rosary?set=${mysteries.id}${date === today() ? '' : `&date=${date}`}`} className={cn(buttonVariants(), 'h-11 shrink-0 px-4 text-[1.0625rem]')}>
						<PixelIcon name="beads" />
						<span className="sm:hidden">Rosary</span>
						<span className="hidden sm:inline">Pray the {mysteries.name}</span>
					</Link>
				)}
				{next && (
					<Link to={next.date === today() ? '/' : `/?date=${next.date}`} className="group ml-auto flex min-w-0 flex-col items-end justify-center overflow-hidden py-1 text-right">
						{/* On a phone the colour's name only; the class joins it where there is room. */}
						<span className="flex items-center gap-1.5 text-sm whitespace-nowrap text-muted-foreground lg:text-base">
							<span className="text-rubric">Tomorrow</span>
							<span className="inline-block size-2.5 outline outline-1 outline-foreground/35" style={{ background: `var(--${next.color})` }} aria-hidden="true" />
							{COLORS[next.color]}
							<span className="hidden sm:inline">· {RANKS[next.rank]}</span>
						</span>
						<span className="max-w-full truncate font-heading text-[1.25rem] leading-tight group-hover:text-rubric">{feastName(next)}</span>
					</Link>
				)}
			</div>
		</nav>
	);
}
