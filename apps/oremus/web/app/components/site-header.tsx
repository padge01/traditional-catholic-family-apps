import { parseISO } from 'date-fns';
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import type { Day } from '@oremus/content/schema';
import oremusO from '~/assets/O.png';
import { ChantButton, ChantDialog } from '~/components/chant-dialog';
import { PixelIcon } from '~/components/pixel-icon';
import { Button, buttonVariants } from '~/components/ui/button';
import { Calendar } from '~/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '~/components/ui/popover';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '~/components/ui/sheet';
import { FIRST, LAST, iso, long, shift, short, today } from '~/lib/dates';
import { titleSize } from '~/lib/feast-title';
import { setEvening } from '~/lib/theme';
import { COLORS, RANKS, feastName, seasonLabel } from '~/lib/liturgy';
import { SECTIONS } from '~/lib/sections';
import { cn } from '~/lib/utils';


/** The same page on another day; today's needs no date in the address. */
function useDayLink() {
	const { pathname, search } = useLocation();
	return (date: string) => {
		const current = new URLSearchParams(search);
		const next = new URLSearchParams();
		if (date !== today()) next.set('date', date);
		if (pathname === '/office' && current.has('hour')) next.set('hour', current.get('hour')!);
		if (pathname === '/mass' && current.get('view') === 'full') next.set('view', 'full');
		return next.size ? `${pathname}?${next}` : pathname;
	};
}

function useSectionLocation() {
	const { pathname, search } = useLocation();
	const date = new URLSearchParams(search).get('date');
	return { pathname, search: date ? `?date=${encodeURIComponent(date)}` : '' };
}

/** The sections; the ✠ marking the current one hangs in the space before its name, so no other name moves. */
function Sections({ items, className }: { items: typeof SECTIONS; className?: string }) {
	const { pathname, search } = useSectionLocation();
	return (
		<div className={cn('gap-5.5 text-[1.0625rem]', className)}>
			{items.map((s) => (
				<NavLink
					key={s.to}
					to={{ pathname: s.to, search }}
					state={s.to === '/about' ? { from: pathname } : undefined}
					end
					className="relative inline-block min-w-11 py-3 text-center whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:before:absolute aria-[current=page]:before:right-full aria-[current=page]:before:mr-1 aria-[current=page]:before:text-rubric aria-[current=page]:before:content-['✠']"
				>
					{s.label}
				</NavLink>
			))}
		</div>
	);
}

/**
 * A silk ribbon marker hanging in the day's colour. On a computer it hangs long at the page's left edge with the colour's
 * name woven in, as the colour is never the only sign; on a phone it is a short plain tab in the bar's first column, and
 * the colour is named in the masthead's rubric instead.
 */
function Ribbon({ color }: { color: Day['color'] }) {
	const style = { '--c': `var(--${color})`, '--c-ink': `var(--${color}-ink)` } as CSSProperties;
	return (
		<div
			className="absolute top-0 left-2 flex h-11 w-5 justify-center bg-(--c) pt-2 text-(--c-ink) [clip-path:polygon(0_0,100%_0,100%_100%,50%_86%,0_100%)] after:absolute after:inset-y-0 after:inset-x-1.25 after:border-x after:border-current/30 data-edge:shadow-[inset_1px_0_0_var(--gold),inset_-1px_0_0_var(--gold)] sm:left-6 wide:h-28 wide:w-7.5 wide:pt-2.5"
			style={style}
			data-edge={color === 'albus' || color === 'niger' ? '' : undefined}
			title={`${COLORS[color]}: the colour of the day`}
		>
			<span className="hidden text-base tracking-[.12em] [writing-mode:vertical-rl] wide:inline">{COLORS[color]}</span>
		</div>
	);
}

/** The name, Oremus, with its gilded initial; it always leads to today. */
function Wordmark({ className }: { className?: string }) {
	return (
		<Link to="/" aria-label="Oremus, today" className={cn('flex min-h-11 items-end font-heading leading-[.9] text-rubric', className)}>
			<img src={oremusO} alt="" className="size-[1.05em] [image-rendering:pixelated]" />
			{/* Keep the full name as text. The image supplies the visible initial. */}
			<span className="pb-[.08em] leading-[.8] first-letter:text-[0rem]">Oremus</span>
		</Link>
	);
}

const ThemeContext = createContext<{ dark: boolean; toggle: () => void } | null>(null);

function PageTheme({ children }: { children: React.ReactNode }) {
	const [dark, setDark] = useState(false);
	useLayoutEffect(() => setDark(document.documentElement.classList.contains('dark')), []);
	function toggle() {
		setEvening(!dark);
		setDark(!dark);
	}
	return <ThemeContext value={{ dark, toggle }}>{children}</ThemeContext>;
}

/** Day pages or evening pages. On a computer a sun or moon in the corner; in the phone's menu, a labelled row. */
function ThemeButton({ labelled = false }: { labelled?: boolean }) {
	const { dark, toggle } = useContext(ThemeContext)!;
	const label = dark ? 'Day pages' : 'Evening pages';
	return labelled ? (
		<Button variant="ghost" className="h-12 w-full justify-start gap-3 px-0 text-xl text-muted-foreground" onClick={toggle}>
			<PixelIcon name={dark ? 'sun' : 'moon'} />
			{label}
		</Button>
	) : (
		<Button variant="ghost" className="size-11 p-0" aria-label={label} onClick={toggle}>
			<PixelIcon name={dark ? 'sun' : 'moon'} />
		</Button>
	);
}

/** The sections in a sheet, on phones, with the day or evening pages switch at its foot. */
function MenuButton() {
	const [open, setOpen] = useState(false);
	const { pathname, search } = useSectionLocation();
	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger render={<Button variant="ghost" className="size-11 p-0 wide:hidden" aria-label="Menu" />}>
				<PixelIcon name="menu" />
			</SheetTrigger>
			<SheetContent side="right" showCloseButton={false} className="w-80 max-w-[86vw] gap-0 overflow-y-auto overscroll-contain border-l-[3px] border-double border-gold bg-card">
				<div className="flex items-center justify-between py-1 pr-1 pl-6">
					<SheetTitle className="font-heading text-[1.75rem] font-normal text-rubric">Sections</SheetTitle>
					<Button variant="ghost" className="size-11 p-0" aria-label="Close" onClick={() => setOpen(false)}>
						<PixelIcon name="close" />
					</Button>
				</div>
				<nav aria-label="Sections" className="flex flex-col px-6">
					{SECTIONS.map((s) => (
						<NavLink
							key={s.to}
							to={{ pathname: s.to, search }}
							state={s.to === '/about' ? { from: pathname } : undefined}
							end
							onClick={() => setOpen(false)}
							className="relative border-b py-3 text-xl text-muted-foreground aria-[current=page]:text-foreground aria-[current=page]:before:absolute aria-[current=page]:before:right-full aria-[current=page]:before:mr-1.5 aria-[current=page]:before:text-rubric aria-[current=page]:before:content-['✠']"
						>
							{s.label}
						</NavLink>
					))}
				</nav>
				<div className="mt-auto border-t px-6 py-2">
					<ChantButton labelled onOpen={() => setOpen(false)} />
					<ThemeButton labelled />
				</div>
			</SheetContent>
		</Sheet>
	);
}

/** Short facts in a row. Each stays whole and they are set apart by space, so a wrapped line never starts or ends on a stray point. */
function Facts({ items, className }: { items: React.ReactNode[]; className?: string }) {
	return (
		<div className={cn('flex flex-wrap items-center justify-center gap-x-3 gap-y-1 wide:gap-x-4', className)}>
			{items.map((item, i) => (
				<span key={i} className="inline-flex items-center justify-center gap-1.5 text-center wide:whitespace-nowrap">
					{item}
				</span>
			))}
		</div>
	);
}

/** Holy days and fasting, in words, with the abstinence fish. */
function observances(day: Day): React.ReactNode[] {
	const keep: React.ReactNode[] = [];
	if (day.holyDay) keep.push('✠ Holy day (US)');
	if (day.fast || day.abstinence)
		keep.push(
			<>
				<PixelIcon name="fish" />
				{day.fast && day.abstinence ? 'Fast and abstinence' : day.fast ? 'Fast' : 'Abstinence'}
			</>
		);
	return keep;
}

/**
 * The feast's name. On a computer, in the header on one line of fixed height (see titleSize), so the header keeps one
 * height whichever day it shows. On a phone, large at the page's top, as many lines as it needs.
 */
function FeastTitle({ name, inHeader }: { name: string; inHeader?: boolean }) {
	return inHeader ? (
		<div className="flex h-11 items-center justify-center" data-title-box="">
			{/* The size goes first: a size given after the line height would reset it. */}
			<h1 className={cn(titleSize(name), 'max-w-[42rem] px-1 text-center font-heading leading-[1.1] text-balance')}>{name}</h1>
		</div>
	) : (
		<h1 className="max-w-[24rem] text-center font-heading text-[1.625rem] leading-[1.15] text-balance">{name}</h1>
	);
}

/** The same page on another day, as the arrows, the date and the Today button all need it. */
function useDayNav(date: string) {
	const link = useDayLink();
	const before = shift(date, -1);
	const after = shift(date, 1);
	return { link, before, after, hasBefore: before >= iso(FIRST), hasAfter: after <= iso(LAST) };
}

/** The date; press it to choose any day from a calendar. */
function DateChooser({ date, className, children }: { date: string; className?: string; children: string }) {
	const navigate = useNavigate();
	const { link } = useDayNav(date);
	const [open, setOpen] = useState(false);
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger
				className={cn('relative inline-flex items-center whitespace-nowrap after:absolute after:-inset-y-1.5 after:inset-x-0', className)}
				aria-label={`${children}: choose a day`}
			>
				<span className="border-b border-dotted border-current">{children}</span>
			</PopoverTrigger>
			<PopoverContent aria-label="Choose a day" className="w-auto p-0" align="center">
				<Calendar
					mode="single"
					selected={parseISO(date)}
					defaultMonth={parseISO(date)}
					startMonth={FIRST}
					endMonth={LAST}
					captionLayout="dropdown"
					labels={{
						labelDayButton: (d, modifiers) =>
							`${modifiers.today ? 'Today, ' : ''}${long(iso(d))}${modifiers.selected ? ', selected' : ''}`
					}}
					onSelect={(d) => {
						if (!d) return;
						setOpen(false);
						navigate(link(iso(d)));
					}}
				/>
			</PopoverContent>
		</Popover>
	);
}

/** Back to today from any other day: the stock small button, its text in ink, not the rubric's red. */
function TodayButton({ date }: { date: string }) {
	const { link } = useDayNav(date);
	const now = today();
	if (date === now) return null;
	return (
		<Link
			to={link(now)}
			aria-label="Go to today"
			className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'relative text-foreground after:absolute after:-inset-y-1.5 after:inset-x-0')}
		>
			Today
		</Link>
	);
}

/**
 * The day between the day before and after; ← and → also turn the day. On a phone it is the sticky bar itself: the
 * ribbon's column, the arrows round the date, and the menu; the date is the same length every day, so nothing in the
 * bar ever moves or changes size. On a computer, the arrows round the feast's name, under the sections.
 */
function DayNav({ date, day }: { date: string; day: Day }) {
	const navigate = useNavigate();
	const { link, before, after, hasBefore, hasAfter } = useDayNav(date);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
			if ((e.target as HTMLElement).closest('input, textarea, select, [role=combobox], [role=listbox], [role=dialog], media-controller, [role=slider], [role=tablist], [role=radiogroup], [role=group], [contenteditable]')) return;
			if (e.key === 'ArrowLeft' && hasBefore) navigate(link(before));
			if (e.key === 'ArrowRight' && hasAfter) navigate(link(after));
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [before, after, hasBefore, hasAfter, link, navigate]);

	// A link to the day before or after, drawn as a button; at the calendar's ends, a button that cannot be pressed.
	const arrowLook = 'h-11 w-11 shrink-0 p-0 text-muted-foreground hover:text-rubric';
	const arrow = (to: string, label: string, icon: 'left' | 'right', ok: boolean) =>
		ok ? (
			<Link to={link(to)} aria-label={label} className={cn(buttonVariants({ variant: 'ghost' }), arrowLook)}>
				<PixelIcon name={icon} />
			</Link>
		) : (
			<Button variant="ghost" className={arrowLook} aria-label={label} disabled>
				<PixelIcon name={icon} />
			</Button>
		);

	return (
		<div
			className="grid h-14 w-full grid-cols-[2rem_2.75rem_minmax(0,1fr)_2.75rem_2.75rem] items-center justify-items-center wide:mx-auto wide:h-auto wide:max-w-3xl wide:grid-cols-[2.75rem_minmax(0,1fr)_2.75rem]"
			data-day-nav=""
		>
			<span className="wide:hidden" />
			{arrow(before, 'The day before', 'left', hasBefore)}
			<div className="min-w-0">
				<DateChooser date={date} className="h-11 text-[0.9375rem] text-foreground min-[360px]:text-[1.0625rem] wide:hidden">
					{short(date)}
				</DateChooser>
				<div className="hidden wide:block">
					<FeastTitle name={feastName(day)} inHeader />
				</div>
			</div>
			{arrow(after, 'The day after', 'right', hasAfter)}
			<MenuButton />
		</div>
	);
}

/** The class and season, and any holy day or fast. */
function rubric(day: Day, withColour = false): React.ReactNode[] {
	return [
		// The phone's ribbon is too small to carry the colour's name, so the phone writes it here.
		`${withColour ? `${COLORS[day.color]} · ` : ''}${RANKS[day.rank]} · ${seasonLabel(day)}`,
		...observances(day)
	];
}

/** The computer's rubric under the name, one line of fixed height: the date, the Today button, the rubric. */
function DayRubric({ date, day }: { date: string; day: Day }) {
	return (
		<div className="flex h-8 items-center gap-4 text-base text-rubric" data-rubric="">
			<Facts
				items={[
					<DateChooser key="date" date={date} className="h-8 text-muted-foreground hover:text-foreground">
						{long(date)}
					</DateChooser>,
					...(date === today() ? [] : [<TodayButton key="today" date={date} />])
				]}
				className="h-8"
			/>
			<Facts items={rubric(day)} />
		</div>
	);
}

/** The phone's masthead, above the page, scrolling away: the name Oremus, the feast, the Today button, the rubric. */
function Masthead({ date, day }: { date?: string; day?: Day }) {
	return (
		<section aria-label="The day" className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 pt-3 wide:hidden" data-rubric="">
			<Wordmark className="text-[2.5rem]" />
			{date && day ? (
				<>
					<FeastTitle name={feastName(day)} />
					<TodayButton date={date} />
					<Facts items={rubric(day, true)} className="text-sm text-rubric" />
				</>
			) : (
				// While the first day loads.
				<div className="h-20" />
			)}
		</section>
	);
}

/**
 * The missal header. On a computer, all of it stays at the top as the page scrolls: the name centred with the sections
 * either side, the feast's name between its arrows, and its rubric. On a phone only a slim bar stays (the ribbon, the
 * date between its arrows, and the menu); the name, the feast and its rubric sit at the page's top and scroll away.
 * With no day (a page Oremus does not have) the bar holds the name instead; `loading` keeps every space while the first
 * day arrives, so nothing moves when it does. The ribbon hangs in the day's colour at the left.
 */
export function SiteHeader({ date, day, loading = false }: { date?: string; day?: Day; loading?: boolean }) {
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
		<PageTheme>
			{/* For the keyboard: the first press of Tab offers a way past the header, straight to the page. */}
			<a href="#main" className="sr-only z-50 bg-background px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring">
				Skip to the page
			</a>
			<header ref={ref} className="sticky top-0 z-40 border-b-[3px] border-double border-gold bg-paper">
				<div className="relative mx-auto max-w-6xl px-2 sm:px-6 wide:pt-1 wide:pb-2">
					<nav aria-label="Sections" className="hidden min-h-12 grid-cols-[1fr_auto_1fr] items-center justify-items-center gap-6 wide:grid">
						<Sections items={SECTIONS.slice(0, 4)} className="flex justify-self-end" />
						<Wordmark className="text-[2.875rem]" />
						<Sections items={SECTIONS.slice(4)} className="flex justify-self-start" />
					</nav>
					{date && day ? (
						<div className="flex flex-col items-center gap-1 wide:h-19 wide:gap-0">
							<DayNav date={date} day={day} />
							<div className="hidden wide:block">
								<DayRubric date={date} day={day} />
							</div>
						</div>
					) : loading ? (
						// While the first day loads: the bar's and the day's space, held so nothing moves when it arrives.
						<div className="h-14 wide:h-19" />
					) : (
						<div className="grid h-14 grid-cols-[2.75rem_1fr_2.75rem] items-center justify-items-center wide:hidden">
							<span />
							<Wordmark className="text-[2rem]" />
							<MenuButton />
						</div>
					)}
					{date && day && <Ribbon color={day.color} />}
					<div inert={loading} className="absolute top-1 right-4 hidden items-center gap-1 wide:flex">
						<ChantButton />
						<ThemeButton />
					</div>
				</div>
			</header>
			<ChantDialog season={day?.season} />
			{((date && day) || loading) && <Masthead date={date} day={day} />}
		</PageTheme>
	);
}
