import { Link } from 'react-router';
import { cn } from '~/lib/utils';

/**
 * A folder on the front page: four of its pictures in a 2×2 grid on a card, with its name and what it holds in words
 * underneath. The whole folder is one link.
 */
export function Folder({ to, name, count, pictures, badge, className }: { to: string; name: string; count: string; pictures: React.ReactNode[]; badge?: React.ReactNode; className?: string }) {
	return (
		<Link to={to} className={cn('group flex min-w-0 flex-col gap-2.5 rounded-lg p-1.5 outline-offset-2 hover:bg-card/70', className)}>
			<span className="relative grid aspect-square grid-cols-2 grid-rows-2 gap-1.5 rounded-md border border-border bg-card p-2 shadow-lift transition-shadow group-hover:shadow-lift-high sm:gap-2 sm:p-2.5">
				{pictures.slice(0, 4).map((p, i) => (
					<span key={i} className="flex min-h-0 min-w-0 items-center justify-center overflow-hidden">
						{p}
					</span>
				))}
				{badge}
			</span>
			<span className="flex min-w-0 flex-col px-0.5">
				<span className="text-lg leading-tight text-foreground group-hover:text-rubric sm:text-xl">{name}</span>
				<span className="text-[0.9375rem] text-muted-foreground">{count}</span>
			</span>
		</Link>
	);
}
