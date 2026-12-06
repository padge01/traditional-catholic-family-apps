import { useEffect, useState } from 'react';
import { data, Link, useNavigate } from 'react-router';
import { AudioLines, BookOpen, Check, Headphones, Image as ImageIcon, Play, RotateCcw, Volume2 } from 'lucide-react';
import type { Route } from './+types/audiobook';
import { useCurrentTime, usePlayer } from '~/audio/player';
import { audiobookProgram } from '~/audio/programs';
import { Cover } from '~/components/cover';
import { PixelIcon } from '~/components/pixel-icon';
import { Scrubber } from '~/components/player/scrubber';
import { SleepTimer } from '~/components/player/sleep-timer';
import { SpeedChooser } from '~/components/player/speed-chooser';
import { Transport } from '~/components/player/transport';
import { Badge } from '~/components/ui/badge';
import { Button, buttonVariants } from '~/components/ui/button';
import { Progress } from '~/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { Toggle } from '~/components/ui/toggle';
import { requireCatalog, totalDuration, type Audiobook, type Painting } from '~/lib/content';
import { clock, countInWords, length } from '~/lib/format';
import { audiobookProgress, browserStore, placeOf, readPlaces, resetPlace, savePlace, usePlaces } from '~/lib/progress';
import { cn } from '~/lib/utils';

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
	const catalog = await requireCatalog();
	const book = catalog.listen.audiobooks.find((b) => b.id === params.id);
	if (!book) throw data('Not found', { status: 404 });
	const shelf =
		catalog.shelves.find((s) => (s.audiobooks ?? []).includes(book.id)) ??
		(book.bookSlug ? catalog.shelves.find((s) => s.books.includes(book.bookSlug!)) : undefined);
	return { book, gallery: catalog.listen.gallery, shelfId: shelf?.id ?? null };
}

export const meta: Route.MetaFunction = ({ loaderData }) => [{ title: loaderData ? `${loaderData.book.title} · Storybook` : 'Storybook' }];

/**
 * An audiobook's player: cover (or paintings), unified Picture Book / Audiobook tab when both editions exist,
 * full book progress and remaining time, scrubber, transport, playback speed, sleep timer, and chapter completion.
 */
export default function AudiobookPage({ loaderData }: Route.ComponentProps) {
	const { book, gallery, shelfId } = loaderData;
	const navigate = useNavigate();
	const player = usePlayer();
	const places = usePlaces();
	const liveTime = useCurrentTime();
	const place = placeOf(places, 'audiobook', book.id);
	const current = player.program?.kind === 'audiobook' && player.program.id === book.id;

	useEffect(() => {
		if (player.isCurrent('audiobook', book.id) || player.playing) return;
		const saved = placeOf(readPlaces(browserStore()), 'audiobook', book.id);
		player.load(audiobookProgram(book), saved && !saved.done ? saved.index : 0, { at: saved && !saved.done ? saved.time : 0 });
		// Only on arriving at this book.
	}, [book.id]);

	const index = current ? player.index : place && !place.done ? place.index : 0;
	const chapter = book.chapters[index];
	const [paintings, setPaintings] = useState(false);

	const stats = audiobookProgress(place, book.chapters, current ? { index: player.index, time: liveTime } : undefined);

	const start = (i: number) => {
		if (current) player.goTo(i);
		else player.load(audiobookProgram(book), i, { play: true });
	};

	const markFinished = () => {
		if (current && player.playing) player.pause();
		savePlace(browserStore(), {
			kind: 'audiobook',
			id: book.id,
			index: book.chapters.length - 1,
			time: book.chapters.at(-1)?.duration ?? 0,
			at: Date.now(),
			done: true,
			completed: book.chapters.map((_, i) => i)
		});
	};

	const startOver = () => {
		if (current) player.load(audiobookProgram(book), 0, { at: 0, play: false, skipSave: true });
		resetPlace(browserStore(), 'audiobook', book.id);
	};

	return (
		<main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pt-3 pb-10 sm:px-6 sm:pt-5">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Link to={shelfId ? `/?shelf=${shelfId}` : '/'} className={cn(buttonVariants({ variant: 'ghost' }), 'h-11 w-fit gap-2 px-2 text-base text-muted-foreground')}>
					<PixelIcon name="left" />
					{shelfId ? 'Shelf' : 'Books'}
				</Link>
				{book.bookSlug && (
					<Tabs
						value="audiobook"
						onValueChange={(v) => {
							if (v === 'book' && book.bookSlug) navigate(`/book/${book.bookSlug}`);
						}}
					>
						<TabsList className="h-10" aria-label="Edition">
							<TabsTrigger value="book" className="gap-1.5 px-3 text-sm">
								<BookOpen className="size-4" aria-hidden="true" />
								Picture Book
							</TabsTrigger>
							<TabsTrigger value="audiobook" className="gap-1.5 px-3 text-sm">
								<Headphones className="size-4" aria-hidden="true" />
								Audiobook
							</TabsTrigger>
						</TabsList>
					</Tabs>
				)}
			</div>

			<div className="grid gap-6 wide:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] wide:gap-12">
				<section aria-label="Player" className="flex flex-col gap-4">
					<div className="mx-auto w-full max-w-[20rem] wide:max-w-[17rem]">
						{paintings && gallery.length ? (
							<Gallery paintings={gallery} />
						) : (
							<Cover path={chapter?.cover ?? book.cover} className="aspect-square w-full rounded-xl shadow-lift" eager />
						)}
					</div>
					<div className="flex flex-col items-center gap-1 text-center">
						<h1 className="font-heading text-[2.25rem] leading-none text-rubric sm:text-[2.75rem]">{book.title}</h1>
						<p className="text-base text-muted-foreground">{book.subtitle}</p>
						<p className="mt-1 text-lg leading-tight text-foreground" aria-live="polite" data-testid="chapter-heading">
							Chapter {index + 1} of {book.chapters.length} · {chapter?.title}
						</p>
						<div className="mt-1 flex w-full max-w-xs flex-col gap-1">
							<Progress value={stats.percent} aria-label={`${book.title}: ${stats.percent}% complete`} className="gap-0" trackClassName="h-1.5" />
							<div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
								<span>{place?.done ? 'Finished' : `${stats.percent}% heard`}</span>
								<span>{place?.done ? 'Done' : `${length(stats.remainingSeconds)} left`}</span>
							</div>
						</div>
					</div>
					{current ? (
						<>
							<Scrubber />
							{player.problem && (
								<p role="alert" className="rounded-lg border-l-4 border-foreground bg-muted px-3 py-2 text-foreground">
									{player.problem}
								</p>
							)}
							<Transport unit="chapter" />
						</>
					) : (
						// Something else is playing: this book waits, ready to start at its place.
						<Button className="mx-auto h-14 gap-3 rounded-full px-8 text-lg shadow-lift" onClick={() => start(index)} data-testid="play-pause">
							<Play fill="currentColor" className="size-6" aria-hidden="true" />
							{place && !place.done ? `Play from ${clock(place.time)}` : 'Play'}
						</Button>
					)}
					{gallery.length > 0 && (
						<Toggle variant="outline" pressed={paintings} onPressedChange={setPaintings} className="mx-auto h-11 gap-2 px-4 text-base aria-pressed:border-2 aria-pressed:border-foreground">
							{paintings ? <Check aria-hidden="true" /> : <ImageIcon aria-hidden="true" />}
							Paintings
						</Toggle>
					)}
					{current && (
						<div className="mt-1 flex flex-col gap-4">
							<SpeedChooser />
							<SleepTimer unit="chapter" />
						</div>
					)}
				</section>

				<Chapters
					book={book}
					index={index}
					current={current}
					playing={current && player.playing}
					completed={stats.completed}
					finished={Boolean(place?.done)}
					hasProgress={Boolean(place)}
					onChoose={start}
					onFinish={markFinished}
					onReset={startOver}
				/>
			</div>
		</main>
	);
}

/** Every chapter, with accurate completion ticks, active indicator, and Mark finished / Start over controls. */
function Chapters({
	book,
	index,
	current,
	playing,
	completed,
	finished,
	hasProgress,
	onChoose,
	onFinish,
	onReset
}: {
	book: Audiobook;
	index: number;
	current: boolean;
	playing: boolean;
	completed: Set<number>;
	finished: boolean;
	hasProgress: boolean;
	onChoose: (i: number) => void;
	onFinish: () => void;
	onReset: () => void;
}) {
	return (
		<section aria-labelledby="chapters-title" className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
				<div className="flex items-baseline gap-2.5">
					<h2 id="chapters-title" className="text-lg text-foreground">
						Chapters
					</h2>
					<span className="text-[0.9375rem] text-muted-foreground">
						{countInWords(book.chapters.length, 'chapter')} · {length(totalDuration(book))}
					</span>
				</div>
				<div className="flex items-center gap-2">
					{finished ? (
						<>
							<Badge variant="outline" className="gap-1 border-foreground text-foreground">
								<Check className="size-3.5" aria-hidden="true" />
								Finished
							</Badge>
							<Button variant="ghost" size="sm" className="h-9 gap-1.5 text-sm text-muted-foreground" onClick={onReset}>
								<RotateCcw className="size-3.5" aria-hidden="true" />
								Start over
							</Button>
						</>
					) : (
						<>
							{hasProgress && (
								<Button variant="ghost" size="sm" className="h-9 gap-1.5 text-sm text-muted-foreground" onClick={onReset}>
									<RotateCcw className="size-3.5" aria-hidden="true" />
									Start over
								</Button>
							)}
							<Button variant="outline" size="sm" className="h-9 gap-1.5 text-sm" onClick={onFinish}>
								<Check className="size-3.5" aria-hidden="true" />
								Mark finished
							</Button>
						</>
					)}
				</div>
			</div>
			<ol className="flex flex-col gap-1.5" data-testid="chapter-list">
				{book.chapters.map((c, i) => {
					const active = i === index && !finished;
					const heard = finished || completed.has(i);
					return (
						<li key={c.id}>
							<button
								type="button"
								onClick={() => onChoose(i)}
								aria-current={active ? 'true' : undefined}
								className={cn(
									'grid min-h-12 w-full grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-transparent px-3 py-2 text-left hover:bg-card',
									active && 'border-2 border-foreground bg-card'
								)}
							>
								<span className="flex justify-center text-muted-foreground" aria-hidden="true">
									{active ? (
										playing ? <AudioLines className="size-5 text-foreground" /> : <Volume2 className="size-5 text-foreground" />
									) : heard ? (
										<Check className="size-5 text-foreground" />
									) : (
										<span className="text-sm tabular-nums">{i + 1}</span>
									)}
								</span>
								<span className="min-w-0">
									<span className={cn('block truncate text-base leading-tight', active ? 'text-foreground' : heard ? 'text-muted-foreground' : 'text-foreground/90')}>
										{c.title}
									</span>
									<span className="sr-only">{active ? (playing ? ', playing' : current ? ', paused' : ', up next') : heard ? ', finished' : ''}</span>
								</span>
								<span className="text-sm text-muted-foreground tabular-nums">{active && playing ? 'Playing' : clock(c.duration)}</span>
							</button>
						</li>
					);
				})}
			</ol>
		</section>
	);
}

const SLIDE_SECONDS = 40;

/** The paintings, one at a time, changing slowly, each with its name and painter. */
function Gallery({ paintings }: { paintings: Painting[] }) {
	const [shown, setShown] = useState(0);
	useEffect(() => {
		const id = window.setInterval(() => setShown((n) => (n + 1) % paintings.length), SLIDE_SECONDS * 1000);
		return () => window.clearInterval(id);
	}, [paintings.length]);
	const p = paintings[shown];
	return (
		<figure className="flex flex-col gap-1.5">
			<Cover key={p.file} path={p.file} whole className="aspect-square w-full rounded-xl shadow-lift [&_img]:animate-in [&_img]:fade-in [&_img]:duration-1000" eager />
			<figcaption className="truncate text-center text-sm text-muted-foreground">
				{p.title} · {p.artist}
			</figcaption>
		</figure>
	);
}
