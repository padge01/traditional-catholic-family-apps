import { Link } from 'react-router';
import { Check, Clock, Headphones } from 'lucide-react';
import { BookCover } from '~/components/cover';
import { Badge } from '~/components/ui/badge';
import { Card, CardContent } from '~/components/ui/card';
import { Progress } from '~/components/ui/progress';
import type { BookSummary } from '~/lib/content';
import { length } from '~/lib/format';
import { placePercent, placeText, type Place } from '~/lib/progress';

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
						{book.audiobookId && (
							<Badge
								variant="secondary"
								className="absolute right-1.5 bottom-1.5 gap-1 border border-border/80 bg-card/95 px-1.5 py-0.5 text-xs text-foreground shadow-xs"
								title="Includes full chaptered audiobook"
							>
								<Headphones className="size-3" aria-hidden="true" />
								<span className="sr-only">Also includes full audiobook</span>
							</Badge>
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
						<Progress
							value={percent}
							aria-label={`${book.title}: ${percent}% read`}
							className="mt-1 gap-0 [&_[data-slot=progress-indicator]]:bg-gold [&_[data-slot=progress-track]]:h-1"
						/>
					</div>
				</CardContent>
			</Card>
		</Link>
	);
}
