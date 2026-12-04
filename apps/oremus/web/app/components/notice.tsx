import { Link } from 'react-router';
import { buttonVariants } from '~/components/ui/button';
import { cn } from '~/lib/utils';

/** A short notice in place of a page (one still being made, or one Oremus does not have), with one way on. */
export function Notice({ title, text, to = '/', action = 'Go to today' }: { title: string; text: string; to?: string; action?: string }) {
	return (
		<main id="main" className="mx-auto flex max-w-xl flex-col items-center gap-6 px-4 py-20 text-center">
			<div>
				<h1 className="font-heading text-4xl text-rubric">{title}</h1>
				<p className="mt-3 text-muted-foreground">{text}</p>
			</div>
			<Link to={to} className={cn(buttonVariants(), 'h-12 px-5 text-[1.0625rem]')}>
				{action}
			</Link>
		</main>
	);
}
