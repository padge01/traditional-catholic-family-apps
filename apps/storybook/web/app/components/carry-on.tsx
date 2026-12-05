import { Link } from 'react-router';
import { Bookmark, ChevronRight } from 'lucide-react';
import { BookCover, Cover } from '~/components/cover';
import { Card, CardContent } from '~/components/ui/card';
import { Progress } from '~/components/ui/progress';
import type { Catalog } from '~/lib/content';
import { placePercent, placeText, type Place } from '~/lib/progress';

/** One calm Card at the top of the front page: back to the book or audiobook begun most recently, with Progress. */
export function CarryOn({ place, catalog }: { place: Place; catalog: Catalog }) {
	const item =
		place.kind === 'audiobook'
			? (() => {
					const a = catalog.listen.audiobooks.find((b) => b.id === place.id);
					return (
						a && {
							to: `/listen/${a.id}`,
							title: a.title,
							percent: placePercent(place, a.chapters.length),
							picture: <Cover path={a.chapters[place.index]?.cover ?? a.cover} className="size-14 rounded-md shadow-xs sm:size-16" eager />
						}
					);
				})()
			: (() => {
					const b = catalog.books.find((x) => x.slug === place.id);
					return (
						b && {
							to: `/book/${b.slug}`,
							title: b.title,
							percent: placePercent(place),
							picture: (
								<div className="w-12 shrink-0 sm:w-14">
									<BookCover path={b.coverThumb ?? b.cover} width={b.coverW} height={b.coverH} compact eager />
								</div>
							)
						}
					);
				})();
	if (!item) return null;
	return (
		<Link to={item.to} className="group block focus-visible:outline-none" data-testid="carry-on">
			<Card className="rounded-xl border border-border bg-card px-3 py-2.5 shadow-lift ring-0 transition-all duration-150 group-hover:border-gold group-hover:shadow-lift-high group-focus-visible:ring-2 group-focus-visible:ring-ring sm:px-4">
				<CardContent className="flex-row items-center gap-3 p-0 sm:gap-4">
					<div className="flex shrink-0 items-center justify-center">{item.picture}</div>
					<div className="flex min-w-0 flex-1 flex-col gap-0.5">
						<span className="flex items-center gap-1.5 text-sm text-rubric">
							<Bookmark className="size-4" aria-hidden="true" />
							Carry on
						</span>
						<span className="truncate text-lg leading-tight text-foreground">{item.title}</span>
						<span className="text-[0.9375rem] text-muted-foreground">{placeText(place)}</span>
						<Progress
							value={item.percent}
							aria-label={`${item.title}: ${item.percent}%`}
							className="mt-1 max-w-xs gap-0 [&_[data-slot=progress-indicator]]:bg-gold [&_[data-slot=progress-track]]:h-1"
						/>
					</div>
					<ChevronRight className="size-6 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
				</CardContent>
			</Card>
		</Link>
	);
}
