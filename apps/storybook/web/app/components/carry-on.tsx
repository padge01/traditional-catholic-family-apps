import { Link } from 'react-router';
import { Bookmark, ChevronRight } from 'lucide-react';
import { BookCover, Cover } from '~/components/cover';
import type { Catalog } from '~/lib/content';
import { placeText, type Place } from '~/lib/progress';

/** One calm line at the top of the front page: back to the book or audiobook begun most recently. */
export function CarryOn({ place, catalog }: { place: Place; catalog: Catalog }) {
	const item =
		place.kind === 'audiobook'
			? (() => {
					const a = catalog.listen.audiobooks.find((b) => b.id === place.id);
					return a && { to: `/listen/${a.id}`, title: a.title, picture: <Cover path={a.chapters[place.index]?.cover ?? a.cover} className="size-full rounded-sm" eager /> };
				})()
			: (() => {
					const b = catalog.books.find((x) => x.slug === place.id);
					return b && { to: `/book/${b.slug}`, title: b.title, picture: <BookCover path={b.coverThumb ?? b.cover} width={b.coverW} height={b.coverH} className="h-full" eager /> };
				})();
	if (!item) return null;
	return (
		<Link
			to={item.to}
			className="group flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 shadow-lift hover:shadow-lift-high sm:gap-4 sm:px-4"
			data-testid="carry-on"
		>
			<span className="flex size-14 shrink-0 items-center justify-center sm:size-16">{item.picture}</span>
			<span className="flex min-w-0 flex-1 flex-col">
				<span className="flex items-center gap-1.5 text-sm text-rubric">
					<Bookmark className="size-4" aria-hidden="true" />
					Carry on
				</span>
				<span className="truncate text-lg leading-tight text-foreground">{item.title}</span>
				<span className="text-[0.9375rem] text-muted-foreground">{placeText(place)}</span>
			</span>
			<ChevronRight className="size-6 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
		</Link>
	);
}
