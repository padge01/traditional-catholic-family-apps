import { useEffect, useState } from 'react';
import { XIcon } from 'lucide-react';
import { AudiobookTile, BookTile } from '~/components/book-tile';
import { Button } from '~/components/ui/button';
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '~/components/ui/drawer';
import { ScrollArea } from '~/components/ui/scroll-area';
import type { Audiobook, BookSummary, Shelf } from '~/lib/content';
import { countInWords } from '~/lib/format';
import { placeOf, type Places } from '~/lib/progress';

type Snapshot = { shelf: Shelf; books: BookSummary[]; audiobooks: Audiobook[] };

/**
 * A shelf popped open in a Base UI Drawer: holds the rendered snapshot until Base UI's `onOpenChangeComplete`
 * finishes the slide-down exit animation so swiping down never flickers or flashes an empty drawer.
 */
export function ShelfDrawer({
	shelf,
	books,
	audiobooks,
	places,
	open,
	onOpenChange
}: {
	shelf: Shelf | null;
	books: BookSummary[];
	audiobooks: Audiobook[];
	places: Places;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const [rendered, setRendered] = useState<Snapshot | null>(() => (shelf ? { shelf, books, audiobooks } : null));
	useEffect(() => {
		if (shelf) setRendered({ shelf, books, audiobooks });
	}, [shelf, books, audiobooks]);

	const active = shelf ? { shelf, books, audiobooks } : rendered;
	const total = active ? active.books.length + active.audiobooks.length : 0;

	return (
		<Drawer
			open={open}
			onOpenChange={onOpenChange}
			onOpenChangeComplete={(isOpen) => {
				if (!isOpen) setRendered(null);
			}}
			swipeDirection="down"
			showSwipeHandle
		>
			<DrawerContent
				className="mx-auto w-full max-w-5xl border-t-[3px] border-x border-double border-t-gold border-x-border bg-paper pb-safe shadow-lift-high data-[swipe-direction=down]:h-[86dvh] data-[swipe-direction=down]:rounded-t-2xl"
				data-testid="shelf-drawer"
			>
				{active && (
					<>
						<DrawerHeader className="relative border-b border-border/80 px-4 pt-2.5 pb-3.5 pr-14 sm:px-6">
							<DrawerTitle className="font-heading text-[2rem] leading-none font-normal text-rubric sm:text-[2.5rem]">
								{active.shelf.label}
							</DrawerTitle>
							<DrawerDescription className="text-base text-muted-foreground">
								{countInWords(total, 'book')}
								{active.shelf.by && ` · ${active.shelf.by}`}
							</DrawerDescription>
							<DrawerClose render={<Button variant="ghost" size="icon-sm" className="absolute top-2.5 right-3.5" />}>
								<XIcon />
								<span className="sr-only">Close</span>
							</DrawerClose>
						</DrawerHeader>
						<ScrollArea className="min-h-0 flex-1">
							<ul className="grid grid-cols-2 gap-3 px-4 py-4 sm:grid-cols-3 sm:gap-4 sm:px-6 sm:py-5 wide:grid-cols-4">
								{active.books.map((b, i) => (
									<li key={`book:${b.slug}`} className="flex min-w-0">
										<BookTile book={b} place={placeOf(places, 'book', b.slug)} eager={i < 6} />
									</li>
								))}
								{active.audiobooks.map((a, i) => (
									<li key={`audio:${a.id}`} className="flex min-w-0">
										<AudiobookTile book={a} place={placeOf(places, 'audiobook', a.id)} eager={active.books.length + i < 6} />
									</li>
								))}
							</ul>
						</ScrollArea>
					</>
				)}
			</DrawerContent>
		</Drawer>
	);
}
