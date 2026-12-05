import { Link } from 'react-router';
import { Check, Clock } from 'lucide-react';
import { BookCover } from '~/components/cover';
import type { BookSummary } from '~/lib/content';
import { length } from '~/lib/format';
import { placeText, type Place } from '~/lib/progress';

/** One picture book on a shelf: its cover whole, its title, author and length, and the family's place in it. */
export function BookTile({ book, place, eager }: { book: BookSummary; place?: Place; eager?: boolean }) {
	return (
		<Link to={`/book/${book.slug}`} className="group flex h-full min-w-0 flex-col gap-2 rounded-lg p-1.5 hover:bg-card/70">
			<BookCover path={book.coverThumb ?? book.cover} width={book.coverW} height={book.coverH} eager={eager} />
			<span className="flex min-w-0 flex-1 flex-col gap-0.5 px-0.5">
				<span className="line-clamp-2 min-h-[2.5em] text-lg leading-tight text-foreground group-hover:text-rubric">{book.title}</span>
				<span className="truncate text-[0.9375rem] text-muted-foreground">{book.author}</span>
				<span className="mt-auto flex items-center gap-1.5 pt-0.5 text-sm text-muted-foreground">
					{place && place.done ? (
						<>
							<Check className="size-4 text-foreground" aria-hidden="true" />
							<span className="text-foreground">{placeText(place)}</span>
						</>
					) : place ? (
						<span className="text-foreground">{placeText(place)}</span>
					) : (
						<>
							<Clock className="size-3.5" aria-hidden="true" />
							{length(book.duration)}
						</>
					)}
				</span>
			</span>
		</Link>
	);
}
