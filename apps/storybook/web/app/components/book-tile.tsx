import { Link } from 'react-router';
import { AudioLines, Check, Clock, Film, Headphones } from 'lucide-react';
import { usePlayer } from '~/audio/player';
import { BookCover, Cover } from '~/components/cover';
import { AspectRatio } from '~/components/ui/aspect-ratio';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent } from '~/components/ui/card';
import { Progress } from '~/components/ui/progress';
import { totalDuration, type Audiobook, type BookSummary } from '~/lib/content';
import { countInWords, length } from '~/lib/format';
import { audiobookProgress, placePercent, placeText, type Place } from '~/lib/progress';
import { cn } from '~/lib/utils';

/**
 * One picture book on a shelf, built on shadcn Card, AspectRatio, Badge, and Progress: its cover matted in a uniform
 * 3:4 frame, title, author, reading length or saved place in words, audiobook indicator when paired, and progress bar.
 */
export function BookTile({ book, place, eager }: { book: BookSummary; place?: Place; eager?: boolean }) {
	const percent = placePercent(place);
	return (
		<Link to={`/book/${book.slug}`} className="group flex h-full w-full min-w-0 focus-visible:outline-none">
			<Card className="flex h-full w-full gap-0 rounded-xl border border-border bg-card p-2 shadow-lift ring-0 transition-all duration-150 group-hover:border-gold group-hover:shadow-lift-high group-focus-visible:ring-2 group-focus-visible:ring-ring sm:p-2.5">
				<CardContent className="flex h-full min-w-0 flex-1 flex-col gap-2 p-0">
					<div className="relative">
						<BookCover path={book.coverThumb ?? book.cover} width={book.coverW} height={book.coverH} eager={eager} />
						{(book.film || book.audiobookId) && (
							<div className="absolute right-1.5 bottom-1.5 flex items-center gap-1">
								{book.film && (
									<Badge
										variant="secondary"
										className="gap-1 border border-border/80 bg-card/95 px-1.5 py-0.5 text-xs text-foreground shadow-xs"
										title="Includes animated film"
									>
										<Film className="size-3" aria-hidden="true" />
										<span>Film</span>
									</Badge>
								)}
								{book.audiobookId && (
									<Badge
										variant="secondary"
										className="gap-1 border border-border/80 bg-card/95 px-1.5 py-0.5 text-xs text-foreground shadow-xs"
										title="Includes full chaptered audiobook"
									>
										<Headphones className="size-3" aria-hidden="true" />
										<span>Audio</span>
									</Badge>
								)}
							</div>
						)}
					</div>
					<div className="flex min-w-0 flex-1 flex-col gap-0.5 px-0.5">
						<span className="line-clamp-2 min-h-[2.4em] text-base leading-tight text-foreground group-hover:text-rubric sm:text-lg">
							{book.title}
						</span>
						<span className="truncate text-sm text-muted-foreground sm:text-[0.9375rem]">{book.author}</span>
						<span className="mt-auto flex items-center gap-1.5 pt-1 text-sm text-muted-foreground">
							{place && place.done ? (
								<>
									<Check className="size-4 shrink-0 text-foreground" aria-hidden="true" />
									<span className="truncate text-foreground">{placeText(place)}</span>
								</>
							) : place ? (
								<span className="truncate text-foreground">{placeText(place)}</span>
							) : (
								<>
									<Clock className="size-3.5 shrink-0" aria-hidden="true" />
									<span>{length(book.duration)}</span>
								</>
							)}
						</span>
						<Progress value={percent} aria-label={`${book.title}: ${percent}% read`} className="mt-1 gap-0" />
					</div>
				</CardContent>
			</Card>
		</Link>
	);
}

/**
 * A chaptered audiobook on the unified bookshelf: shares the exact Card, 3:4 matted cover, and Progress structure as
 * BookTile, marked with a Headphones badge and chapter/remaining status.
 */
export function AudiobookTile({ book, place, eager }: { book: Audiobook; place?: Place; eager?: boolean }) {
	const player = usePlayer();
	const active = player.program?.kind === 'audiobook' && player.program.id === book.id;
	const stats = audiobookProgress(place, book.chapters);
	return (
		<Link to={`/listen/${book.id}`} className="group flex h-full w-full min-w-0 focus-visible:outline-none">
			<Card
				className={cn(
					'flex h-full w-full gap-0 rounded-xl border border-border bg-card p-2 shadow-lift ring-0 transition-all duration-150 group-hover:border-gold group-hover:shadow-lift-high group-focus-visible:ring-2 group-focus-visible:ring-ring sm:p-2.5',
					active && 'border-2 border-foreground'
				)}
			>
				<CardContent className="flex h-full min-w-0 flex-1 flex-col gap-2 p-0">
					<div className="relative">
						<AspectRatio ratio={3 / 4} className="w-full overflow-hidden rounded-md border border-border/70 bg-leaf p-1.5 shadow-lift">
							<Cover path={book.cover} whole className="size-full bg-transparent" eager={eager} />
						</AspectRatio>
						<Badge
							variant="secondary"
							className="absolute right-1.5 bottom-1.5 gap-1 border border-border/80 bg-card/95 px-1.5 py-0.5 text-xs text-foreground shadow-xs"
						>
							<Headphones className="size-3" aria-hidden="true" />
							<span>Audio</span>
						</Badge>
					</div>
					<div className="flex min-w-0 flex-1 flex-col gap-0.5 px-0.5">
						<span className="line-clamp-2 min-h-[2.4em] text-base leading-tight text-foreground group-hover:text-rubric sm:text-lg">
							{book.title}
						</span>
						<span className="truncate text-sm text-muted-foreground sm:text-[0.9375rem]">
							{countInWords(book.chapters.length, 'chapter')}
						</span>
						<span className="mt-auto flex items-center gap-1.5 pt-1 text-sm text-muted-foreground">
							{active ? (
								<>
									<AudioLines className="size-4 shrink-0 text-foreground" aria-hidden="true" />
									<span className="truncate text-foreground">{player.playing ? 'Playing' : 'Paused'}</span>
								</>
							) : place?.done ? (
								<>
									<Check className="size-4 shrink-0 text-foreground" aria-hidden="true" />
									<span className="truncate text-foreground">Finished</span>
								</>
							) : place ? (
								<span className="truncate text-foreground">{length(stats.remainingSeconds)} left</span>
							) : (
								<>
									<Clock className="size-3.5 shrink-0" aria-hidden="true" />
									<span>{length(totalDuration(book))}</span>
								</>
							)}
						</span>
						<Progress value={stats.percent} aria-label={`${book.title}: ${stats.percent}% heard`} className="mt-1 gap-0" />
					</div>
				</CardContent>
			</Card>
		</Link>
	);
}
