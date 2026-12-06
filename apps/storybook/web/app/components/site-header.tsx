import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { BookOpen, Headphones } from 'lucide-react';
import { PixelIcon } from '~/components/pixel-icon';
import { Button } from '~/components/ui/button';
import { isEvening, setEvening } from '~/lib/theme';

/** Books is the shelves and the books on them; Listen is the audiobooks and music. */
const SECTIONS = [
	{ to: '/', label: 'Books', icon: BookOpen, owns: (path: string) => !path.startsWith('/listen') },
	{ to: '/listen', label: 'Listen', icon: Headphones, owns: (path: string) => path.startsWith('/listen') }
] as const;

/** Day pages or evening pages: a sun or moon, named in words beside it from a tablet up. */
function ThemeButton() {
	const [evening, setState] = useState(false);
	useEffect(() => setState(isEvening()), []);
	const label = evening ? 'Day pages' : 'Evening pages';
	return (
		<Button
			variant="ghost"
			className="h-11 min-w-11 gap-2 px-2.5 text-base text-muted-foreground hover:text-foreground"
			aria-label={label}
			onClick={() => {
				setEvening(!evening);
				setState(!evening);
			}}
		>
			<PixelIcon name={evening ? 'sun' : 'moon'} />
			<span className="hidden sm:inline">{evening ? 'Day' : 'Evening'}</span>
		</Button>
	);
}

/**
 * The one header on every page: the name, Books and Listen, and the day or evening pages, over a double gold rule. It
 * is one row of one height everywhere, so nothing under it moves between pages. The current section is marked by its
 * ink, a gold rule under it, and aria-current, never by colour alone.
 */
export function SiteHeader() {
	const { pathname } = useLocation();
	const ref = useRef<HTMLElement>(null);
	// The header's height goes to --header-h for whatever must keep clear of it.
	useLayoutEffect(() => {
		const header = ref.current;
		if (!header) return;
		const root = document.documentElement;
		const watch = new ResizeObserver(() => root.style.setProperty('--header-h', `${header.getBoundingClientRect().height}px`));
		watch.observe(header);
		return () => watch.disconnect();
	}, []);
	return (
		<>
			<a href="#main" className="sr-only z-50 bg-background px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring">
				Skip to the page
			</a>
			<header ref={ref} className="z-40 shrink-0 border-b-[3px] border-double border-gold bg-paper standalone:pt-[max(0.75rem,env(safe-area-inset-top,0px))]">
				<div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:h-16 sm:gap-6 sm:px-6">
					<Link to="/" aria-label="Storybook, the bookshelf" className="flex min-h-11 shrink-0 items-center font-heading text-[2rem] leading-none text-rubric sm:text-[2.5rem]">
						Storybook
					</Link>
					<nav aria-label="Sections" className="flex min-w-0 flex-1 items-center justify-center gap-1 sm:justify-start sm:gap-3">
						{SECTIONS.map((s) => (
							<Link
								key={s.to}
								to={s.to}
								aria-current={s.owns(pathname) ? 'page' : undefined}
								className="relative inline-flex h-11 items-center gap-1.5 px-2 text-[1.0625rem] whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-2 aria-[current=page]:after:bottom-1 aria-[current=page]:after:h-[3px] aria-[current=page]:after:bg-foreground sm:px-3"
							>
								<s.icon className="hidden size-4 sm:block" aria-hidden="true" />
								{s.label}
							</Link>
						))}
					</nav>
					<ThemeButton />
				</div>
			</header>
		</>
	);
}
