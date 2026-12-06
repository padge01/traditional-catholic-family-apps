import { XIcon } from 'lucide-react';
import { BookTile } from '~/components/book-tile';
import { Button } from '~/components/ui/button';
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '~/components/ui/drawer';
import { ScrollArea } from '~/components/ui/scroll-area';
import type { BookSummary, Shelf } from '~/lib/content';
import { countInWords } from '~/lib/format';
import { placeOf, type Places } from '~/lib/progress';

/**
 * A shelf popped open in a Base UI Drawer: genuine thumb swipe-to-dismiss, concentric rounded top corners, gold rule,
 * grabber bar, and an inner ScrollArea holding the uniform Card book tiles.
 */
export function ShelfSheet({
	shelf,
	books,
	places,
	open,
	onOpenChange
}: {
	shelf: Shelf | null;
	books: BookSummary[];
	places: Places;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down" showSwipeHandle>
			<DrawerContent
				className="mx-auto w-full max-w-5xl border-t-[3px] border-x border-double border-t-gold border-x-border bg-paper pb-safe shadow-lift-high [--drawer-bleed-background:var(--background)] [--drawer-content-height:86dvh] [--drawer-content-max-height:88dvh] data-[swipe-direction=down]:rounded-t-2xl"
				data-testid="shelf-sheet"
			>
				{shelf && (
					<>
						<DrawerHeader className="relative border-b border-border/80 px-4 pt-2.5 pb-3.5 pr-14 text-left! sm:px-6">
							<DrawerTitle className="font-heading text-[2rem] leading-none font-normal text-rubric sm:text-[2.5rem]">
								{shelf.label}
							</DrawerTitle>
							<DrawerDescription className="text-base text-muted-foreground">
								{countInWords(books.length, 'book')}
								{shelf.by && ` · ${shelf.by}`}
							</DrawerDescription>
							<DrawerClose
								render={<Button variant="ghost" size="icon-sm" className="absolute top-2.5 right-3.5" />}
							>
								<XIcon />
								<span className="sr-only">Close</span>
							</DrawerClose>
						</DrawerHeader>
						<ScrollArea className="min-h-0 flex-1">
							<ul className="grid grid-cols-2 gap-3 px-4 py-4 sm:grid-cols-3 sm:gap-4 sm:px-6 sm:py-5 wide:grid-cols-4">
								{books.map((b, i) => (
									<li key={b.slug} className="flex min-w-0">
										<BookTile book={b} place={placeOf(places, 'book', b.slug)} eager={i < 6} />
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
