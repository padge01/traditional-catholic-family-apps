import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { Route } from './+types/home';
import { CarryOn } from '~/components/carry-on';
import { BookCover } from '~/components/cover';
import { Folder } from '~/components/folder';
import { ShelfSheet } from '~/components/shelf-sheet';
import { requireCatalog } from '~/lib/content';
import { countInWords } from '~/lib/format';
import { browserStore, carryOn, readPlaces, usePlaces } from '~/lib/progress';

export async function clientLoader() {
	const catalog = await requireCatalog();
	return { catalog, initialPlaces: readPlaces(browserStore()) };
}

export const meta: Route.MetaFunction = () => [{ title: 'Storybook' }];

/**
 * The front page: "Carry on" with the book or audiobook begun last, then the four balanced shelf folders (each showing
 * four uniform matted covers). Pressing a folder pops the shelf open in a swipeable Base UI Drawer.
 */
export default function Home({ loaderData }: Route.ComponentProps) {
	const { catalog, initialPlaces } = loaderData;
	const livePlaces = usePlaces();
	const places = Object.keys(livePlaces).length ? livePlaces : initialPlaces;
	const place = useMemo(() => carryOn(places), [places]);
	const [params, setParams] = useSearchParams();
	const bySlug = useMemo(() => new Map(catalog.books.map((b) => [b.slug, b])), [catalog.books]);

	const openId = params.get('shelf');
	const activeShelf = useMemo(() => catalog.shelves.find((s) => s.id === openId) ?? null, [catalog.shelves, openId]);
	const activeBooks = useMemo(
		() => (activeShelf ? activeShelf.books.flatMap((slug) => bySlug.get(slug) ?? []) : []),
		[activeShelf, bySlug]
	);

	const openShelf = (id: string) => setParams({ shelf: id });
	const closeShelf = (open: boolean) => {
		if (!open) setParams({}, { replace: true });
	};

	return (
		<main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-5 pb-10 sm:px-6 sm:pt-8">
			{place && <CarryOn place={place} catalog={catalog} />}
			<h1 className="sr-only">The bookshelf</h1>
			<ul className="grid grid-cols-2 gap-3.5 sm:gap-6 wide:grid-cols-4" aria-label="Shelves">
				{catalog.shelves.map((shelf, s) => (
					<li key={shelf.id} className="flex min-w-0">
						<Folder
							name={shelf.label}
							count={countInWords(shelf.books.length, 'book')}
							onOpen={() => openShelf(shelf.id)}
							pictures={shelf.books.slice(0, 4).map((slug) => {
								const b = bySlug.get(slug);
								return b && <BookCover key={slug} path={b.coverThumb ?? b.cover} width={b.coverW} height={b.coverH} compact eager={s < 4} />;
							})}
						/>
					</li>
				))}
			</ul>
			<ShelfSheet shelf={activeShelf} books={activeBooks} places={places} open={Boolean(activeShelf)} onOpenChange={closeShelf} />
		</main>
	);
}
