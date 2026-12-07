import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { data, Link, useNavigate, useSearchParams } from 'react-router';
import { BookOpen, Check, Film, Headphones, Music, Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import { pageAt } from '@storybook-app/core/timing';
import { blocks } from '@storybook-app/core/words';
import type { Route } from './+types/book';
import { SKIP, usePlayer, useFrameTime } from '~/audio/player';
import { bookMusicId, bookMusicProgram, bookProgram } from '~/audio/programs';
import { PixelIcon } from '~/components/pixel-icon';
import { Button, buttonVariants } from '~/components/ui/button';
import { ScrollArea } from '~/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group';
import { loadBook, type Book, type Page } from '~/lib/content';
import { length } from '~/lib/format';
import { mediaUrl } from '~/lib/media';
import { browserStore, placeOf, readPlaces, savePlace } from '~/lib/progress';
import { pageStart, spotAt } from '~/lib/reading';
import { cn } from '~/lib/utils';

type Voice = number | 'music';

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
	const book = await loadBook(params.slug);
	if (!book) throw data('Not found', { status: 404 });
	return { book, place: placeOf(readPlaces(browserStore()), 'book', book.slug) };
}

export const meta: Route.MetaFunction = ({ loaderData }) => [{ title: loaderData ? `${loaderData.book.title} · Storybook` : 'Storybook' }];

/**
 * The unified book opener: one place for a picture book's read-aloud narrations, optional "I'll read" music, optional
 * animated film, and optional full audiobook tab. Fits cleanly inside the viewport on every phone and desktop.
 */
export default function Reader({ loaderData }: Route.ComponentProps) {
	const { book, place } = loaderData;
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const player = usePlayer();
	const program = useMemo(() => bookProgram(book), [book]);
	const musicProgram = useMemo(() => bookMusicProgram(book), [book]);
	const active = player.program?.kind === 'book' && player.program.id === book.slug;
	const musicActive = Boolean(musicProgram && player.program?.kind === 'music' && player.program.id === bookMusicId(book.slug));

	const view: 'book' | 'film' = params.get('view') === 'film' && book.film ? 'film' : 'book';
	const hasEditions = Boolean(book.film || book.audiobookId);

	const begun = place && !place.done ? place : undefined;
	const [voice, setVoice] = useState<Voice>(() =>
		musicActive ? 'music' : active ? player.index : Math.min(begun?.index ?? 0, book.readings.length - 1)
	);
	const readingIndex = voice === 'music' ? 0 : voice;
	const timings = book.readings[readingIndex].timings;
	const [shownPage, setShownPage] = useState(() => (begun ? (begun.page ?? pageAt(timings, begun.time)) : 0));

	const following = view === 'book' && voice !== 'music' && active && player.index === voice;
	const t = useFrameTime(following);
	const spot = following ? spotAt(timings, t) : null;
	const page = spot ? spot.page : shownPage;
	const word = spot ? spot.word : -1;
	const last = book.pages.length - 1;

	// Whatever page the reading reaches stays shown when it stops.
	useEffect(() => {
		if (spot) setShownPage(spot.page);
	}, [spot?.page]);

	const switchView = useCallback(
		(next: string) => {
			if (next === 'audiobook' && book.audiobookId) {
				navigate(`/listen/${book.audiobookId}`);
				return;
			}
			if (next === 'film' && book.film) {
				player.pause();
				setParams({ view: 'film' }, { replace: true });
				return;
			}
			if (next === 'book') {
				setParams({}, { replace: true });
			}
		},
		[book.audiobookId, book.film, navigate, player, setParams]
	);

	const turn = useCallback(
		(to: number) => {
			const p = Math.min(Math.max(0, to), last);
			setShownPage(p);
			if (following) player.seek(pageStart(timings, p));
			else
				savePlace(browserStore(), { kind: 'book', id: book.slug, index: readingIndex, time: pageStart(timings, p), at: Date.now(), done: false, page: p, pages: book.pages.length });
		},
		[following, player, timings, last, book, readingIndex]
	);

	const playPause = useCallback(() => {
		if (voice === 'music') {
			if (!musicProgram) return;
			if (musicActive) player.toggle();
			else player.load(musicProgram, 0, { play: true });
			return;
		}
		if (following) player.toggle();
		else player.load(program, voice, { at: pageStart(timings, page), play: true });
	}, [voice, musicProgram, musicActive, following, player, program, timings, page]);

	const skipBy = useCallback(
		(delta: number) => {
			if (voice === 'music') return;
			if (following) {
				player.skip(delta);
				return;
			}
			const duration = book.readings[voice].duration;
			const target = Math.min(Math.max(0, pageStart(timings, page) + delta), Math.max(0, duration - 0.25));
			setShownPage(pageAt(timings, target));
			player.load(program, voice, { at: target, play: false });
		},
		[voice, following, player, book.readings, timings, page, program]
	);

	const jumpToWord = useCallback(
		(wordIndex: number) => {
			if (voice === 'music') return;
			const at = timings[page]?.times[wordIndex];
			if (at === undefined) return;
			if (following) {
				player.seek(at);
				if (!player.playing) player.play();
			} else {
				player.load(program, voice, { at, play: true });
			}
		},
		[voice, timings, page, following, player, program]
	);

	const chooseVoice = (next: Voice) => {
		if (next === voice) return;
		const wasPlaying = (active || musicActive) && player.playing;
		setVoice(next);
		if (next === 'music') {
			if (!musicProgram) return;
			if (wasPlaying) player.load(musicProgram, 0, { play: true });
			else if (active) player.pause();
			return;
		}
		if (wasPlaying || active || musicActive) {
			player.load(program, next, { at: pageStart(book.readings[next].timings, page), play: wasPlaying });
		}
	};

	// ← and → turn the page; the space bar plays or pauses (unless watching the film or inside a control).
	useEffect(() => {
		if (view !== 'book') return;
		const onKey = (e: KeyboardEvent) => {
			if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
			const target = e.target as HTMLElement;
			if (target.closest('input, textarea, select, [role=slider], [role=group], [role=dialog]')) return;
			if (e.key === 'ArrowLeft') turn(page - 1);
			else if (e.key === 'ArrowRight') turn(page + 1);
			else if (e.key === ' ' && !target.closest('button, a')) {
				e.preventDefault();
				playPause();
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [view, turn, playPause, page]);

	const p = book.pages[page];
	const playing = voice === 'music' ? musicActive && player.playing : following && player.playing;
	return (
		<main id="main" className="mx-auto flex h-full w-full max-w-6xl flex-col overflow-hidden px-4 pt-2 sm:px-6 sm:pt-3">
			<div className="flex shrink-0 items-center gap-2 pb-2">
				<Link to={`/?shelf=${book.shelf}`} className={cn(buttonVariants({ variant: 'ghost' }), 'h-10 shrink-0 gap-1.5 px-2 text-base text-muted-foreground')} aria-label="Back to the shelf">
					<PixelIcon name="left" />
					<span className="hidden sm:inline">Shelf</span>
				</Link>
				<h1 className="min-w-0 flex-1 truncate text-center text-lg text-foreground sm:text-xl">{book.title}</h1>
				{hasEditions ? (
					<Tabs value={view} onValueChange={switchView}>
						<TabsList className="h-9" aria-label="Edition">
							<TabsTrigger value="book" className="gap-1.5 px-2.5 text-sm">
								<BookOpen className="size-3.5" aria-hidden="true" />
								<span className="hidden sm:inline">Picture Book</span>
								<span className="sm:hidden">Read</span>
							</TabsTrigger>
							{book.film && (
								<TabsTrigger value="film" className="gap-1.5 px-2.5 text-sm">
									<Film className="size-3.5" aria-hidden="true" />
									<span className="hidden sm:inline">{book.film.label}</span>
									<span className="sm:hidden">Film</span>
								</TabsTrigger>
							)}
							{book.audiobookId && (
								<TabsTrigger value="audiobook" className="gap-1.5 px-2.5 text-sm">
									<Headphones className="size-3.5" aria-hidden="true" />
									<span className="hidden sm:inline">Audiobook</span>
									<span className="sm:hidden">Listen</span>
								</TabsTrigger>
							)}
						</TabsList>
					</Tabs>
				) : (
					<span className="w-10 shrink-0 sm:w-20" aria-hidden="true" />
				)}
			</div>

			{view === 'film' && book.film ? (
				<section
					aria-label={book.film.label}
					data-testid="book-film"
					className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 pb-4"
				>
					<div className="flex min-h-0 w-full flex-1 items-center justify-center">
						<video
							key={book.film.file}
							src={mediaUrl(book.film.file)}
							poster={book.film.poster ? mediaUrl(book.film.poster) : undefined}
							controls
							playsInline
							preload="metadata"
							onPlay={() => player.pause()}
							className="max-h-full w-full max-w-full rounded-xl border border-border/70 bg-black shadow-lift sm:h-full sm:w-auto"
						>
							{book.film.captions && <track kind="captions" src={mediaUrl(book.film.captions)} default />}
						</video>
					</div>
					<p className="shrink-0 text-center text-sm text-muted-foreground sm:text-base">
						{book.film.label} · {length(book.film.duration)}
					</p>
				</section>
			) : (
				<>
					<article
						aria-label={page ? `Page ${page} of ${last}` : 'Title page'}
						className="grid min-h-0 flex-1 grid-rows-[minmax(0,44%)_minmax(0,1fr)] gap-3 pb-2 wide:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] wide:grid-rows-1 wide:items-center wide:gap-10"
					>
						<Picture page={p} />
						<Words
							page={p}
							pageIndex={page}
							word={word}
							showNote={book.readings.length === 1 && !book.music}
							onWord={voice === 'music' ? undefined : jumpToWord}
						/>
					</article>

					<Controls
						book={book}
						page={page}
						voice={voice}
						playing={playing}
						onTurn={turn}
						onPlay={playPause}
						onSkip={skipBy}
						onVoice={chooseVoice}
					/>
				</>
			)}
		</main>
	);
}

/** The page's picture on its leaf, sized strictly to fit its viewport cell at its own proportions. */
const Picture = memo(function Picture({ page }: { page: Page }) {
	return (
		<div className="flex h-full min-h-0 w-full items-center justify-center [container-type:size]">
			<div
				className="aspect-(--r) w-[min(100cqw,calc(100cqh*var(--r)))] rounded-md border border-border/70 bg-leaf p-1.5 shadow-lift"
				style={{ '--r': `${page.w} / ${page.h}` } as React.CSSProperties}
			>
				<img key={page.img} src={mediaUrl(page.img)} alt="" width={page.w} height={page.h} decoding="async" className="cover-print block size-full object-contain" />
			</div>
		</div>
	);
});

/**
 * The page's words inside a Base UI ScrollArea: short pages center cleanly, longer pages scroll smoothly inside the
 * text region without ever pushing the illustration or bottom controls off screen.
 */
const Words = memo(function Words({
	page,
	pageIndex,
	word,
	showNote,
	onWord
}: {
	page: Page;
	pageIndex: number;
	word: number;
	showNote: boolean;
	onWord?: (index: number) => void;
}) {
	const viewportRef = useRef<HTMLDivElement>(null);
	const contentRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		viewportRef.current?.scrollTo({ top: 0 });
	}, [pageIndex]);

	useEffect(() => {
		const lit = contentRef.current?.querySelector<HTMLElement>('[data-said]');
		const vp = viewportRef.current;
		if (!lit || !vp) return;
		const lr = lit.getBoundingClientRect();
		const vr = vp.getBoundingClientRect();
		if (lr.top < vr.top + 8 || lr.bottom > vr.bottom - 8) lit.scrollIntoView({ block: 'center', behavior: 'smooth' });
	}, [word]);

	return (
		<ScrollArea viewportRef={viewportRef} className="h-full min-h-0 w-full">
			<div
				ref={contentRef}
				data-testid="story-words"
				className={cn(
					'flex min-h-full flex-col justify-center py-1 font-story text-[1.25rem] leading-snug text-pretty text-foreground sm:text-[1.5rem] sm:leading-normal wide:text-[1.75rem]',
					'[&_[data-w]]:rounded-[3px] [&_[data-w]]:transition-[background-color,box-shadow] [&_[data-w]]:duration-100',
					'[&_[data-said]]:bg-mark [&_[data-said]]:shadow-[inset_0_-2px_0_var(--mark-line)]'
				)}
				style={{ WebkitFontSmoothing: 'antialiased' }}
			>
				{blocks(page).map((b, bi) => {
					const Tag = b.kind === 'heading' ? (page.title ? 'h2' : 'h3') : 'p';
					return (
						<Tag
							key={bi}
							className={cn(
								'mb-[0.55em] last:mb-0',
								b.kind === 'heading' && (page.title ? 'text-center text-[1.5em] leading-[1.15] font-medium text-balance' : 'text-[1.05em] font-semibold text-balance text-muted-foreground'),
								b.kind === 'moral' && 'text-center text-muted-foreground italic',
								b.kind === 'para' && page.title && 'text-center text-muted-foreground italic',
								b.kind === 'para' && page.verse && 'leading-[1.4]'
							)}
						>
							{b.lines.map((line, li) => (
								<span key={li}>
									{li > 0 && <br />}
									{line.map((w, wi) => (
										<span key={w.i}>
											{wi > 0 && ' '}
											<span
												data-w={w.i}
												data-said={w.i === word ? '' : undefined}
												onClick={onWord ? () => onWord(w.i) : undefined}
												className={onWord ? 'cursor-pointer hover:bg-mark/50' : undefined}
											>
												{w.w}
											</span>
										</span>
									))}
								</span>
							))}
						</Tag>
					);
				})}
				{page.note && showNote && <p className="mt-3 text-[0.65em] text-muted-foreground italic">{page.note}</p>}
			</div>
		</ScrollArea>
	);
});

/** The reader's controls, permanently anchored at the foot of the viewport. */
function Controls({
	book,
	page,
	voice,
	playing,
	onTurn,
	onPlay,
	onSkip,
	onVoice
}: {
	book: Book;
	page: number;
	voice: Voice;
	playing: boolean;
	onTurn: (page: number) => void;
	onPlay: () => void;
	onSkip: (seconds: number) => void;
	onVoice: (v: Voice) => void;
}) {
	const last = book.pages.length - 1;
	const showVoices = book.readings.length > 1 || Boolean(book.music);
	const showSkip = voice !== 'music';
	const playLabel = voice === 'music' ? (playing ? 'Pause music' : 'Play music') : playing ? 'Pause' : 'Read to me';
	const skipBtn = 'relative size-11 p-0 text-foreground sm:size-12 [&_svg:not([class*=size-])]:size-6';
	return (
		<div className="shrink-0 -mx-4 border-t-[3px] border-double border-gold bg-paper px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] sm:-mx-6 sm:px-6">
			{showVoices && (
				<ToggleGroup
					value={[String(voice)]}
					onValueChange={(v) => {
						const picked = v[0];
						if (picked === undefined) return;
						onVoice(picked === 'music' ? 'music' : Number(picked));
					}}
					variant="outline"
					spacing={2}
					className="mx-auto mb-2 flex w-fit max-w-full flex-wrap justify-center"
					aria-label="Who reads it"
				>
					{book.readings.map((r, i) => (
						<ToggleGroupItem key={r.id} value={String(i)} className="h-10 gap-1.5 px-3 text-[0.9375rem] aria-pressed:border-2 aria-pressed:border-foreground">
							{voice === i && <Check className="size-4" aria-hidden="true" />}
							{r.label ?? `Reading ${i + 1}`}
						</ToggleGroupItem>
					))}
					{book.music && (
						<ToggleGroupItem value="music" className="h-10 gap-1.5 px-3 text-[0.9375rem] aria-pressed:border-2 aria-pressed:border-foreground">
							{voice === 'music' ? <Check className="size-4" aria-hidden="true" /> : <Music className="size-3.5" aria-hidden="true" />}
							I’ll read
						</ToggleGroupItem>
					)}
				</ToggleGroup>
			)}
			<div className="mx-auto grid max-w-xl grid-cols-[1fr_auto_1fr] items-center gap-2">
				<Button variant="outline" className="h-11 gap-2 justify-self-start px-3 text-base sm:h-12" onClick={() => onTurn(page - 1)} disabled={page === 0} aria-label="Page before">
					<PixelIcon name="left" />
					<span className="hidden sm:inline">Before</span>
				</Button>
				<div className="flex flex-col items-center gap-0.5">
					<div className="flex items-center gap-2 sm:gap-3">
						{showSkip && (
							<Button variant="ghost" className={skipBtn} aria-label={`Back ${SKIP} seconds`} onClick={() => onSkip(-SKIP)}>
								<RotateCcw />
								<span className="absolute text-[0.5625rem] font-bold" aria-hidden="true">
									{SKIP}
								</span>
							</Button>
						)}
						<Button className="size-12 rounded-full p-0 shadow-lift sm:size-14 [&_svg:not([class*=size-])]:size-6 sm:[&_svg:not([class*=size-])]:size-7" onClick={onPlay} aria-label={playLabel} data-testid="play-pause">
							{playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" className="translate-x-0.5" />}
						</Button>
						{showSkip && (
							<Button variant="ghost" className={skipBtn} aria-label={`On ${SKIP} seconds`} onClick={() => onSkip(SKIP)}>
								<RotateCw />
								<span className="absolute text-[0.5625rem] font-bold" aria-hidden="true">
									{SKIP}
								</span>
							</Button>
						)}
					</div>
					<span className="text-sm text-muted-foreground tabular-nums" data-testid="page-number">
						{page ? `Page ${page} of ${last}` : 'Title page'}
					</span>
				</div>
				<Button variant="outline" className="h-11 gap-2 justify-self-end px-3 text-base sm:h-12" onClick={() => onTurn(page + 1)} disabled={page === last} aria-label="Page after">
					<span className="hidden sm:inline">After</span>
					<PixelIcon name="right" />
				</Button>
			</div>
		</div>
	);
}
