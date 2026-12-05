import { Headphones } from 'lucide-react';
import type { Route } from './+types/home';
import { CarryOn } from '~/components/carry-on';
import { BookCover, Cover } from '~/components/cover';
import { Folder } from '~/components/folder';
import { requireCatalog } from '~/lib/content';
import { countInWords } from '~/lib/format';
import { browserStore, carryOn, readPlaces } from '~/lib/progress';

export async function clientLoader() {
	const catalog = await requireCatalog();
	return { catalog, carryOn: carryOn(readPlaces(browserStore())) };
}

export const meta: Route.MetaFunction = () => [{ title: 'Storybook' }];

/**
 * The front page: "Carry on" with the book begun last, then each shelf as a folder of four covers with its name and
 * book count in words, and the audiobooks and music in a folder of their own.
 */
export default function Home({ loaderData }: Route.ComponentProps) {
	const { catalog, carryOn: place } = loaderData;
	const bySlug = new Map(catalog.books.map((b) => [b.slug, b]));
	const { audiobooks, music } = catalog.listen;
	const listenPictures = [...audiobooks.map((a) => a.cover), ...music.map((m) => m.cover)];
	return (
		<main id="main" className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pt-5 pb-10 sm:px-6 sm:pt-8">
			{place && <CarryOn place={place} catalog={catalog} />}
			<h1 className="sr-only">The bookshelf</h1>
			<ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-8 wide:grid-cols-4" aria-label="Shelves">
				{listenPictures.length > 0 && (
					<li className="flex min-w-0">
						<Folder
							to="/listen"
							name="Audiobooks & Music"
							count={[audiobooks.length && countInWords(audiobooks.length, 'audiobook'), music.length && countInWords(music.length, 'piece of music', 'pieces of music').toLowerCase()].filter(Boolean).join(' and ')}
							className="w-full"
							badge={
								<span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-sm border border-border bg-card px-1.5 py-0.5 text-sm text-foreground shadow-sm">
									<Headphones className="size-3.5" aria-hidden="true" />
									Listen
								</span>
							}
							pictures={listenPictures.slice(0, 4).map((path) => <Cover key={path} path={path} className="size-full rounded-sm shadow-lift" />)}
						/>
					</li>
				)}
				{catalog.shelves.map((shelf, s) => (
					<li key={shelf.id} className="flex min-w-0">
						<Folder
							to={`/shelf/${shelf.id}`}
							name={shelf.label}
							count={countInWords(shelf.books.length, 'book')}
							className="w-full"
							pictures={shelf.books.slice(0, 4).map((slug) => {
								const b = bySlug.get(slug);
								return b && <BookCover path={b.coverThumb ?? b.cover} width={b.coverW} height={b.coverH} className="h-full" eager={s < 4} />;
							})}
						/>
					</li>
				))}
			</ul>
		</main>
	);
}
