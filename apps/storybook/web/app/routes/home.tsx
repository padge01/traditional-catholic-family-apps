import { useMemo, useSyncExternalStore } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Route } from './+types/home';
import { CarryOn } from '~/components/carry-on';
import { BookCover } from '~/components/cover';
import { Folder } from '~/components/folder';
import { PixelIcon } from '~/components/pixel-icon';
import { ShelfDrawer, ShelfGrid } from '~/components/shelf-drawer';
import { buttonVariants } from '~/components/ui/button';
import { requireCatalog } from '~/lib/content';
import { countInWords } from '~/lib/format';
import { carryOn, usePlaces } from '~/lib/progress';
import { cn } from '~/lib/utils';

const DESKTOP_MEDIA = '(min-width: 640px)';

function subscribeDesktop(onChange: () => void) {
	const mql = window.matchMedia(DESKTOP_MEDIA);
	mql.addEventListener('change', onChange);
	return () => mql.removeEventListener('change', onChange);
}

function getIsDesktop() {
	return typeof window !== 'undefined' && window.matchMedia(DESKTOP_MEDIA).matches;
}

/** Desktop (640px+) opens a shelf as a full page under SiteHeader; phones keep the swipe-down Drawer. */
function useIsDesktop() {
	return useSyncExternalStore(subscribeDesktop, getIsDesktop, () => false);
}

export async function clientLoader() {
	return { catalog: await requireCatalog() };
}

export const meta: Route.MetaFunction = () => [{ title: 'Storybook' }];

/**
 * The front page: "Carry on" with the book or audiobook begun last, then the four unified shelf folders (holding
 * every picture book and chaptered audiobook with zero duplicates). On desktop, opening a folder shows a full shelf
 * page beneath the site header; on phones, it opens the swipeable bottom Drawer.
 */
export default function Home({ loaderData }: Route.ComponentProps) {
	const { catalog } = loaderData;
	const places = usePlaces();
	const place = useMemo(() => carryOn(places), [places]);
	const [params, setParams] = useSearchParams();
	const isDesktop = useIsDesktop();
	const bySlug = useMemo(() => new Map(catalog.books.map((b) => [b.slug, b])), [catalog.books]);
	const byAudioId = useMemo(() => new Map(catalog.listen.audiobooks.map((a) => [a.id, a])), [catalog.listen.audiobooks]);

	const openId = params.get('shelf');
	const activeShelf = useMemo(() => catalog.shelves.find((s) => s.id === openId) ?? null, [catalog.shelves, openId]);
	const activeBooks = useMemo(
		() => (activeShelf ? activeShelf.books.flatMap((slug) => bySlug.get(slug) ?? []) : []),
		[activeShelf, bySlug]
	);
	const activeAudiobooks = useMemo(
		() => (activeShelf ? (activeShelf.audiobooks ?? []).flatMap((id) => byAudioId.get(id) ?? []) : []),
		[activeShelf, byAudioId]
	);

	const openShelf = (id: string) => setParams({ shelf: id });
	const closeShelf = (open: boolean) => {
		if (!open) setParams({}, { replace: true });
	};

	if (isDesktop && activeShelf) {
		const total = activeBooks.length + activeAudiobooks.length;
		return (
			<main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pt-5 pb-10 sm:px-6 sm:pt-7" data-testid="shelf-page">
				<div className="flex flex-col gap-2 border-b border-border/80 pb-4">
					<Link to="/" className={cn(buttonVariants({ variant: 'ghost' }), 'h-10 w-fit -ml-2 gap-1.5 px-2 text-base text-muted-foreground')}>
						<PixelIcon name="left" />
						All shelves
					</Link>
					<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
						<h1 className="font-heading text-[2.25rem] leading-none font-normal text-rubric sm:text-[2.75rem]">
							{activeShelf.label}
						</h1>
						<p className="text-base text-muted-foreground">
							{countInWords(total, 'book')}
							{activeShelf.by && ` · ${activeShelf.by}`}
						</p>
					</div>
				</div>
				<ShelfGrid label={activeShelf.label} books={activeBooks} audiobooks={activeAudiobooks} places={places} />
			</main>
		);
	}

	return (
		<main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-5 pb-10 sm:px-6 sm:pt-8">
			{place && <CarryOn place={place} catalog={catalog} />}
			<h1 className="sr-only">The bookshelf</h1>
			<ul className="grid grid-cols-2 gap-3.5 sm:gap-6 wide:grid-cols-4" aria-label="Shelves">
				{catalog.shelves.map((shelf, s) => {
					const total = shelf.books.length + (shelf.audiobooks?.length ?? 0);
					return (
						<li key={shelf.id} className="flex min-w-0">
							<Folder
								name={shelf.label}
								count={countInWords(total, 'book')}
								onOpen={() => openShelf(shelf.id)}
								pictures={shelf.books.slice(0, 4).map((slug) => {
									const b = bySlug.get(slug);
									return b && <BookCover key={slug} path={b.coverThumb ?? b.cover} width={b.coverW} height={b.coverH} compact eager={s < 4} />;
								})}
							/>
						</li>
					);
				})}
			</ul>
			{!isDesktop && (
				<ShelfDrawer
					shelf={activeShelf}
					books={activeBooks}
					audiobooks={activeAudiobooks}
					places={places}
					open={Boolean(activeShelf)}
					onOpenChange={closeShelf}
				/>
			)}
		</main>
	);
}
