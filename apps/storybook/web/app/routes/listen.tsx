import { Link, useSearchParams } from 'react-router';
import { AudioLines, Bookmark, Check, Headphones, Music, Pause, Play, Repeat } from 'lucide-react';
import type { Route } from './+types/listen';
import { usePlayer } from '~/audio/player';
import { MUSIC_ID, musicProgram } from '~/audio/programs';
import { Cover } from '~/components/cover';
import { RepeatChooser } from '~/components/player/repeat-chooser';
import { SleepTimer } from '~/components/player/sleep-timer';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent } from '~/components/ui/card';
import { Progress } from '~/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs';
import { requireCatalog, totalDuration, type Audiobook, type MusicTrack } from '~/lib/content';
import { countInWords, length } from '~/lib/format';
import { audiobookProgress, browserStore, placeOf, placeText, readPlaces, usePlaces, type Place } from '~/lib/progress';
import { cn } from '~/lib/utils';

export async function clientLoader() {
	const catalog = await requireCatalog();
	return { listen: catalog.listen, initialPlaces: readPlaces(browserStore()) };
}

export const meta: Route.MetaFunction = () => [{ title: 'Listen · Storybook' }];

type Tab = 'audiobooks' | 'music';

/** Listen: chaptered audiobooks with live progress and completion, and calm music that plays at a press. */
export default function Listen({ loaderData }: Route.ComponentProps) {
	const { listen, initialPlaces } = loaderData;
	const livePlaces = usePlaces();
	const places = Object.keys(livePlaces).length ? livePlaces : initialPlaces;
	const [search, setSearch] = useSearchParams();
	const tab: Tab = search.get('tab') === 'music' ? 'music' : 'audiobooks';
	return (
		<main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pt-5 pb-10 sm:px-6 sm:pt-8">
			<h1 className="font-heading text-[2.5rem] leading-none text-rubric sm:text-[3rem]">Listen</h1>
			<Tabs
				value={tab}
				onValueChange={(v) => setSearch(v === 'music' ? { tab: 'music' } : {}, { replace: true, preventScrollReset: true })}
				className="gap-5"
			>
				<TabsList variant="line" className="h-12! w-full justify-start gap-2 border-b border-border pb-1 sm:w-fit" aria-label="Listen">
					<TabsTrigger value="audiobooks" className="h-11 flex-none gap-2 px-3 text-base data-active:font-bold">
						<Headphones aria-hidden="true" />
						Audiobooks
						<span className="text-muted-foreground tabular-nums">{listen.audiobooks.length}</span>
					</TabsTrigger>
					<TabsTrigger value="music" className="h-11 flex-none gap-2 px-3 text-base data-active:font-bold">
						<Music aria-hidden="true" />
						Music
						<span className="text-muted-foreground tabular-nums">{listen.music.length}</span>
					</TabsTrigger>
				</TabsList>
				<TabsContent value="audiobooks">
					<ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 wide:grid-cols-3" aria-label="Audiobooks">
						{listen.audiobooks.map((book, i) => (
							<li key={book.id} className="flex min-w-0">
								<AudiobookCard book={book} place={placeOf(places, 'audiobook', book.id)} eager={i < 6} />
							</li>
						))}
					</ul>
				</TabsContent>
				<TabsContent value="music">
					<MusicList music={listen.music} />
				</TabsContent>
			</Tabs>
		</main>
	);
}

/** An audiobook Card: cover, title, chapters, live progress bar, remaining time, and Finished badge. */
function AudiobookCard({ book, place, eager }: { book: Audiobook; place?: Place; eager: boolean }) {
	const player = usePlayer();
	const playing = player.program?.kind === 'audiobook' && player.program.id === book.id;
	const stats = audiobookProgress(place, book.chapters);
	return (
		<Link to={`/listen/${book.id}`} className="group flex w-full min-w-0 focus-visible:outline-none">
			<Card
				className={cn(
					'w-full gap-0 rounded-xl border border-border bg-card p-3 shadow-lift ring-0 transition-all duration-150 group-hover:border-gold group-hover:shadow-lift-high group-focus-visible:ring-2 group-focus-visible:ring-ring',
					playing && 'border-2 border-foreground'
				)}
			>
				<CardContent className="flex-row gap-3 p-0 sm:gap-4">
					<Cover path={book.cover} className="size-24 shrink-0 rounded-md sm:size-28" eager={eager} />
					<div className="flex min-w-0 flex-1 flex-col gap-0.5">
						<span className="line-clamp-2 text-lg leading-tight text-foreground group-hover:text-rubric">{book.title}</span>
						<span className="line-clamp-1 text-[0.9375rem] text-muted-foreground">{book.subtitle}</span>
						<span className="text-sm text-muted-foreground">
							{countInWords(book.chapters.length, 'chapter')} · {place && !place.done ? `${length(stats.remainingSeconds)} left` : length(totalDuration(book))}
						</span>
						<div className="mt-auto flex flex-col gap-1.5 pt-1.5">
							<span className="flex items-center gap-1.5 text-sm text-foreground">
								{playing ? (
									<>
										<AudioLines className="size-4 shrink-0" aria-hidden="true" />
										<span className="truncate">
											{player.playing ? 'Playing' : 'Paused'} · Chapter {player.index + 1}
										</span>
									</>
								) : place?.done ? (
									<>
										<Check className="size-4 shrink-0" aria-hidden="true" />
										<span>Finished</span>
									</>
								) : place ? (
									<>
										<Bookmark className="size-4 shrink-0" aria-hidden="true" />
										<span className="truncate">{placeText(place)}</span>
									</>
								) : null}
							</span>
							{(place || playing) && (
								<Progress
									value={stats.percent}
									aria-label={`${book.title}: ${stats.percent}% heard`}
									className="gap-0 [&_[data-slot=progress-indicator]]:bg-gold [&_[data-slot=progress-track]]:h-1"
								/>
							)}
						</div>
					</div>
				</CardContent>
			</Card>
		</Link>
	);
}

/** The music: one press plays a piece, and the rest follow it round. The one playing is marked in words and by an icon. */
function MusicList({ music }: { music: MusicTrack[] }) {
	const player = usePlayer();
	const current = player.program?.kind === 'music' && player.program.id === MUSIC_ID ? player.index : -1;
	return (
		<div className="flex flex-col gap-6">
			<ul className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Music">
				{music.map((m, i) => {
					const isCurrent = i === current;
					return (
						<li key={m.id} className="flex min-w-0">
							<button
								type="button"
								onClick={() => (isCurrent ? player.toggle() : player.load(musicProgram(music), i, { play: true }))}
								aria-label={isCurrent && player.playing ? `Pause ${m.title}` : `Play ${m.title}`}
								className="group flex w-full min-w-0 text-left focus-visible:outline-none"
								data-testid="music-track"
							>
								<Card
									className={cn(
										'w-full gap-0 rounded-xl border border-border bg-card p-3 shadow-lift ring-0 transition-all duration-150 group-hover:border-gold group-hover:shadow-lift-high group-focus-visible:ring-2 group-focus-visible:ring-ring',
										isCurrent && 'border-2 border-foreground'
									)}
								>
									<CardContent className="flex-row items-center gap-3 p-0">
										<Cover path={m.cover} className="size-16 shrink-0 rounded-md" />
										<div className="flex min-w-0 flex-1 flex-col">
											<span className="truncate text-lg leading-tight text-foreground">{m.title}</span>
											<span className="truncate text-[0.9375rem] text-muted-foreground">{m.subtitle}</span>
											<span className="flex items-center gap-1.5 text-sm text-muted-foreground">
												{length(m.duration)}
												{isCurrent && (
													<Badge variant="outline" className="gap-1 border-foreground text-foreground">
														<AudioLines aria-hidden="true" />
														{player.playing ? 'Playing' : 'Paused'}
													</Badge>
												)}
											</span>
										</div>
										<span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
											{isCurrent && player.playing ? <Pause className="size-5" fill="currentColor" /> : <Play className="size-5 translate-x-px" fill="currentColor" />}
										</span>
									</CardContent>
								</Card>
							</button>
						</li>
					);
				})}
			</ul>
			{current >= 0 && (
				<Card className="rounded-xl border border-border bg-card p-4 shadow-lift ring-0">
					<CardContent className="grid gap-5 p-0 sm:grid-cols-2">
						<section aria-labelledby="repeat-title" className="flex flex-col gap-2">
							<h2 id="repeat-title" className="flex items-center gap-2 text-base text-muted-foreground">
								<Repeat className="size-4" aria-hidden="true" />
								Repeat
							</h2>
							<RepeatChooser />
						</section>
						<SleepTimer unit="piece" />
					</CardContent>
				</Card>
			)}
		</div>
	);
}
