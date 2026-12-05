import { useEffect, useState } from 'react';
import { data, Link } from 'react-router';
import { AudioLines, Check, Image as ImageIcon, Play, Volume2 } from 'lucide-react';
import type { Route } from './+types/audiobook';
import { usePlayer } from '~/audio/player';
import { audiobookProgram } from '~/audio/programs';
import { Cover } from '~/components/cover';
import { PixelIcon } from '~/components/pixel-icon';
import { Scrubber } from '~/components/player/scrubber';
import { SleepTimer } from '~/components/player/sleep-timer';
import { Transport } from '~/components/player/transport';
import { Button, buttonVariants } from '~/components/ui/button';
import { Toggle } from '~/components/ui/toggle';
import { requireCatalog, totalDuration, type Audiobook, type Painting } from '~/lib/content';
import { clock, countInWords, length } from '~/lib/format';
import { browserStore, placeOf, readPlaces } from '~/lib/progress';
import { cn } from '~/lib/utils';

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
	const catalog = await requireCatalog();
	const book = catalog.listen.audiobooks.find((b) => b.id === params.id);
	if (!book) throw data('Not found', { status: 404 });
	return { book, gallery: catalog.listen.gallery, place: placeOf(readPlaces(browserStore()), 'audiobook', book.id) };
}

export const meta: Route.MetaFunction = ({ loaderData }) => [{ title: loaderData ? `${loaderData.book.title} · Storybook` : 'Storybook' }];

/**
 * An audiobook's player: its picture (or the paintings, slowly), the chapter playing, the bar, the controls, the sleep
 * timer, and every chapter. Opening it readies the place reached, unless something else is playing (that plays on
 * until Play is pressed here).
 */
export default function AudiobookPage({ loaderData }: Route.ComponentProps) {
	const { book, gallery, place } = loaderData;
	const player = usePlayer();
	const current = player.program?.kind === 'audiobook' && player.program.id === book.id;

	useEffect(() => {
		if (player.isCurrent('audiobook', book.id) || player.playing) return;
		player.load(audiobookProgram(book), place && !place.done ? place.index : 0, { at: place && !place.done ? place.time : 0 });
		// Only on arriving at this book.
	}, [book.id]);

	const index = current ? player.index : place && !place.done ? place.index : 0;
	const chapter = book.chapters[index];
	const [paintings, setPaintings] = useState(false);

	const start = (i: number) => {
		if (current) player.goTo(i);
		else player.load(audiobookProgram(book), i, { play: true });
	};

	return (
		<main id="main" className="mx-auto flex max-w-6xl flex-col gap-4 px-4 pt-3 pb-10 sm:px-6 sm:pt-5">
			<Link to="/listen" className={cn(buttonVariants({ variant: 'ghost' }), 'h-11 w-fit gap-2 px-2 text-base text-muted-foreground')}>
				<PixelIcon name="left" />
				Listen
			</Link>
			<div className="grid gap-6 wide:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] wide:gap-12">
				<section aria-label="Player" className="flex flex-col gap-4">
					<div className="mx-auto w-full max-w-[22rem] wide:max-w-[17rem]">
						{paintings && gallery.length ? (
							<Gallery paintings={gallery} />
						) : (
							<Cover path={chapter?.cover ?? book.cover} className="aspect-square w-full rounded-md shadow-lift" eager />
						)}
					</div>
					<div className="flex flex-col items-center gap-0.5 text-center">
						<h1 className="font-heading text-[2.25rem] leading-none text-rubric sm:text-[2.75rem]">{book.title}</h1>
						<p className="text-base text-muted-foreground">{book.subtitle}</p>
						<p className="mt-2 text-lg leading-tight text-foreground" aria-live="polite" data-testid="chapter-heading">
							Chapter {index + 1} of {book.chapters.length} · {chapter?.title}
						</p>
					</div>
					{current ? (
						<>
							<Scrubber />
							{player.problem && (
								<p role="alert" className="rounded-md border-l-4 border-foreground bg-muted px-3 py-2 text-foreground">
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
					{current && <SleepTimer unit="chapter" className="mt-2" />}
				</section>
				<Chapters book={book} index={index} current={current} playing={current && player.playing} doneUpTo={index} onChoose={start} />
			</div>
		</main>
	);
}

/** Every chapter. The one playing has a border and a speaker; those before it, a tick; each says so in words too. */
function Chapters({ book, index, current, playing, doneUpTo, onChoose }: { book: Audiobook; index: number; current: boolean; playing: boolean; doneUpTo: number; onChoose: (i: number) => void }) {
	return (
		<section aria-labelledby="chapters-title" className="flex flex-col gap-2">
			<h2 id="chapters-title" className="flex items-baseline justify-between gap-3 border-b border-border pb-2 text-lg text-foreground">
				Chapters
				<span className="text-[0.9375rem] text-muted-foreground">
					{countInWords(book.chapters.length, 'chapter')} · {length(totalDuration(book))}
				</span>
			</h2>
			<ol className="flex flex-col gap-1.5" data-testid="chapter-list">
				{book.chapters.map((c, i) => {
					const active = i === index;
					const heard = i < doneUpTo;
					return (
						<li key={c.id}>
							<button
								type="button"
								onClick={() => onChoose(i)}
								aria-current={active ? 'true' : undefined}
								className={cn(
									'grid min-h-12 w-full grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-transparent px-3 py-2 text-left hover:bg-card',
									active && 'border-2 border-foreground bg-card'
								)}
							>
								<span className="flex justify-center text-muted-foreground" aria-hidden="true">
									{active ? (
										playing ? <AudioLines className="size-5 text-foreground" /> : <Volume2 className="size-5 text-foreground" />
									) : heard ? (
										<Check className="size-5" />
									) : (
										<span className="text-sm tabular-nums">{i + 1}</span>
									)}
								</span>
								<span className="min-w-0">
									<span className={cn('block truncate text-base leading-tight', active ? 'text-foreground' : 'text-foreground/90')}>{c.title}</span>
									<span className="sr-only">{active ? (playing ? ', playing' : current ? ', paused' : ', up next') : heard ? ', heard' : ''}</span>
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
			<Cover key={p.file} path={p.file} whole className="aspect-square w-full rounded-md shadow-lift [&_img]:animate-in [&_img]:fade-in [&_img]:duration-1000" eager />
			<figcaption className="truncate text-center text-sm text-muted-foreground">
				{p.title} · {p.artist}
			</figcaption>
		</figure>
	);
}
