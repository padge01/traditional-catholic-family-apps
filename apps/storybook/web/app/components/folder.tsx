import { Card, CardContent } from '~/components/ui/card';
import { cn } from '~/lib/utils';

/**
 * A shelf folder on the front page built on shadcn Card with concentric corners (rounded-2xl → rounded-lg → rounded-sm):
 * four uniform matted covers in a 2×2 grid, with its title and book count underneath. Pressing it opens the Drawer.
 */
export function Folder({
	name,
	count,
	pictures,
	onOpen,
	className
}: {
	name: string;
	count: string;
	pictures: React.ReactNode[];
	onOpen: () => void;
	className?: string;
}) {
	return (
		<button
			type="button"
			onClick={onOpen}
			className={cn('group flex w-full min-w-0 flex-col text-left focus-visible:outline-none', className)}
		>
			<Card className="w-full gap-0 rounded-2xl border border-border bg-card p-2.5 shadow-lift ring-0 transition-all duration-150 group-hover:border-gold group-hover:shadow-lift-high group-focus-visible:ring-2 group-focus-visible:ring-ring sm:p-3">
				<CardContent className="gap-2.5 p-0">
					<div className="grid grid-cols-2 gap-1.5 rounded-lg bg-muted/55 p-1.5 sm:gap-2 sm:p-2">
						{pictures.slice(0, 4).map((p, i) => (
							<div key={i} className="min-w-0">
								{p}
							</div>
						))}
					</div>
					<div className="flex min-w-0 flex-col gap-0.5 px-1 pt-0.5">
						<span className="line-clamp-2 text-lg leading-tight text-foreground group-hover:text-rubric sm:text-xl">{name}</span>
						<span className="text-[0.9375rem] text-muted-foreground">{count}</span>
					</div>
				</CardContent>
			</Card>
		</button>
	);
}
