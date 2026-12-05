import { data, Link } from 'react-router';
import type { Route } from './+types/shelf';
import { PixelIcon } from '~/components/pixel-icon';
import { BookTile } from '~/components/book-tile';
import { buttonVariants } from '~/components/ui/button';
import { requireCatalog } from '~/lib/content';
import { countInWords } from '~/lib/format';
import { browserStore, placeOf, readPlaces } from '~/lib/progress';
import { cn } from '~/lib/utils';

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
	const catalog = await requireCatalog();
	const shelf = catalog.shelves.find((s) => s.id === params.id);
	if (!shelf) throw data('Not found', { status: 404 });
	const bySlug = new Map(catalog.books.map((b) => [b.slug, b]));
	const books = shelf.books.flatMap((slug) => bySlug.get(slug) ?? []);
	return { shelf, books, places: readPlaces(browserStore()) };
}

export const meta: Route.MetaFunction = ({ loaderData }) => [{ title: loaderData ? `${loaderData.shelf.label} · Storybook` : 'Storybook' }];

/** One shelf, opened: every book on it, its cover whole, with title, author, length and place. */
export default function Shelf({ loaderData }: Route.ComponentProps) {
	const { shelf, books, places } = loaderData;
	return (
		<main id="main" className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pt-3 pb-10 sm:px-6 sm:pt-5">
			<div className="flex flex-col gap-1">
				<Link to="/" className={cn(buttonVariants({ variant: 'ghost' }), 'h-11 w-fit gap-2 px-2 text-base text-muted-foreground')}>
					<PixelIcon name="left" />
					All shelves
				</Link>
				<h1 className="font-heading text-[2.5rem] leading-none text-rubric sm:text-[3rem]">{shelf.label}</h1>
				<p className="text-base text-muted-foreground">
					{countInWords(books.length, 'book')}
					{shelf.by && ` · ${shelf.by}`}
				</p>
			</div>
			<ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-7 wide:grid-cols-5">
				{books.map((b, i) => (
					<li key={b.slug} className="flex min-w-0">
						<BookTile book={b} place={placeOf(places, 'book', b.slug)} eager={i < 6} />
					</li>
				))}
			</ul>
		</main>
	);
}
