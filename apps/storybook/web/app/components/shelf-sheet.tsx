import { BookTile } from '~/components/book-tile';
import { ScrollArea } from '~/components/ui/scroll-area';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '~/components/ui/sheet';
import type { BookSummary, Shelf } from '~/lib/content';
import { countInWords } from '~/lib/format';
import { placeOf, type Places } from '~/lib/progress';

/**
 * A shelf popped open in a Base UI Sheet: slides smoothly up with a rounded parchment frame, gold rule, book count,
 * and an inner ScrollArea holding the uniform Card book tiles.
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
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="bottom"
				className="mx-auto flex w-full max-w-5xl flex-col gap-0 overflow-hidden rounded-t-2xl border-t-[3px] border-x border-double border-t-gold border-x-border bg-paper p-0 pb-safe shadow-lift-high data-[side=bottom]:h-[86dvh]"
				data-testid="shelf-sheet"
			>
				<div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-border" aria-hidden="true" />
				{shelf && (
					<>
						<SheetHeader className="shrink-0 border-b border-border/80 px-4 pt-3 pb-3.5 pr-14 sm:px-6">
							<SheetTitle className="font-heading text-[2rem] leading-none font-normal text-rubric sm:text-[2.5rem]">
								{shelf.label}
							</SheetTitle>
							<SheetDescription className="text-base text-muted-foreground">
								{countInWords(books.length, 'book')}
								{shelf.by && ` · ${shelf.by}`}
							</SheetDescription>
						</SheetHeader>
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
			</SheetContent>
		</Sheet>
	);
}
