import type { Day, Line, Picture } from '@oremus/content/schema';
import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { MissalText } from '~/components/missal-text';
import { Notice } from '~/components/notice';
import { PixelIcon } from '~/components/pixel-icon';
import { Button, buttonVariants } from '~/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '~/components/ui/sheet';
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group';
import { day, mass, picture } from '~/lib/content';
import { dateFrom, today } from '~/lib/dates';
import { COLORS, RANKS, feastName } from '~/lib/liturgy';
import { chosen, mainMassIndex, massName, massParts, type Part } from '~/lib/mass';
import { cn } from '~/lib/utils';
import type { Route } from './+types/mass';

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
	const date = dateFrom(new URL(request.url));
	const d = await day(date);
	if (!d) throw new Response('Not found', { status: 404 });
	const [m, art] = await Promise.all([mass(d.mass), picture(d.picture)]);
	return { date, day: d, mass: m, art };
}

export function HydrateFallback() {
	return <main id="main" className="min-h-[80dvh]" />;
}

export function meta({ loaderData }: Route.MetaArgs) {
	return [{ title: loaderData ? `The Mass: ${feastName(loaderData.day)} · Oremus` : 'The Mass · Oremus' }];
}

// ——— The language ———

type Lang = 'en' | 'la' | 'both';
const LANGS: { value: Lang; label: string; short?: string }[] = [
	{ value: 'en', label: 'English' },
	{ value: 'la', label: 'Latin' },
	{ value: 'both', label: 'Side by side', short: 'Both' }
];
const isLang = (s: string | null): s is Lang => LANGS.some((l) => l.value === s);

/**
 * English, Latin, or both side by side, remembered on this device. The page draws only in the browser (it has a
 * clientLoader and HydrateFallback), so the choice is read before its first paint and nothing changes after.
 */
function useLang(): [Lang, (l: Lang) => void] {
	const [lang, setLang] = useState<Lang>(() => {
		try {
			const kept = localStorage.getItem('mass-lang');
			return isLang(kept) ? kept : 'en';
		} catch {
			return 'en';
		}
	});
	return [
		lang,
		(l) => {
			setLang(l);
			try {
				localStorage.setItem('mass-lang', l);
			} catch {
				/* not remembered */
			}
		}
	];
}

// ——— The text ———

const TEXT = 'text-[1.1875rem] leading-[1.7] text-pretty';

/**
 * The Latin beside the English. Where the two print the same lines, each Latin line sits beside its English on a
 * computer, and above it on a phone in a smaller, quieter hand. Where they differ (a rubric printed in one only), the two
 * stand as whole columns, the Latin first, each named.
 */
function SideBySide({ part }: { part: Part }) {
	const paired = part.la.length === part.en.length;
	const heads = (
		<>
			<p className="text-sm text-rubric lg:text-base">Latin</p>
			<p className="text-sm text-rubric lg:text-base">English</p>
		</>
	);
	if (!paired)
		return (
			<div className="grid gap-x-8 gap-y-6 wide:grid-cols-2">
				<section lang="la" aria-label="Latin" className="flex flex-col gap-2">
					<p className="text-sm text-rubric lg:text-base">Latin</p>
					<MissalText lines={part.la} className={TEXT} />
				</section>
				<section aria-label="English" className="flex flex-col gap-2">
					<p className="text-sm text-rubric lg:text-base">English</p>
					<MissalText lines={part.en} className={TEXT} />
				</section>
			</div>
		);
	return (
		<div className={cn('flex flex-col gap-4', TEXT)}>
			<div aria-hidden="true" className="hidden gap-x-8 wide:grid wide:grid-cols-2">
				{heads}
			</div>
			{part.la.map((la: Line, i) => {
				const en = part.en[i];
				if (la === 0 && en === 0) return null;
				return (
					<div key={i} className="grid gap-1 wide:grid-cols-2 wide:gap-x-8">
						<div lang="la" className="text-[0.9em] text-muted-foreground wide:text-[1em] wide:text-foreground">
							<MissalText lines={[la]} />
						</div>
						<MissalText lines={[en]} />
					</div>
				);
			})}
		</div>
	);
}

/** A part in the chosen language: one language opens with a gilded initial, as each proper does in a missal. */
function PartText({ part, lang }: { part: Part; lang: Lang }) {
	if (lang === 'both') return <SideBySide part={part} />;
	return (
		<div lang={lang}>
			<MissalText lines={part[lang]} initial className={cn('flow-root', TEXT)} />
		</div>
	);
}

// ——— Beside the text ———

/** The day's picture in its gilded frame, sized to the room it is given (--frame-h), with its name under it. */
function FramedPicture({ art, className }: { art: Picture; className?: string }) {
	return (
		<figure
			style={{ '--ratio': art.w / art.h } as React.CSSProperties}
			className={cn('mx-auto flex w-[min(100%,calc(var(--frame-h)*var(--ratio)_+_1rem_+_6px))] flex-col gap-2', className)}
		>
			<div className="border-[3px] border-double border-gold bg-card p-2 shadow-[3px_3px_0_var(--border)]">
				<img src={`${import.meta.env.BASE_URL}media/${art.file}`} alt={art.caption || art.title} width={art.w} height={art.h} className="block h-auto w-full" />
			</div>
			<figcaption className="text-sm text-muted-foreground wide:text-base">
				<span className="font-heading text-[1.25rem] leading-tight text-foreground">{art.title}</span>
				{art.by && <span className="block">{art.by}</span>}
			</figcaption>
		</figure>
	);
}

/** Where a day has no picture: its feast on a card in the same gilded frame, its colour named beside its swatch. */
function FeastCard({ day: d }: { day: Day }) {
	return (
		<div className="mx-auto flex w-full max-w-sm flex-col gap-2 border-[3px] border-double border-gold bg-card p-5 text-center shadow-[3px_3px_0_var(--border)]">
			<p className="font-heading text-[1.75rem] leading-tight text-balance">{feastName(d)}</p>
			{d.title && <p className="text-base text-muted-foreground">{d.title}</p>}
			<p className="flex items-center justify-center gap-1.5 text-base text-muted-foreground">
				<span className="inline-block size-2.5 outline outline-1 outline-foreground/35" style={{ background: `var(--${d.color})` }} aria-hidden="true" />
				{COLORS[d.color]} · {RANKS[d.rank]}
			</p>
		</div>
	);
}

type IndexProps = { parts: Part[]; active: number; onSelect: (i: number) => void };

/** One row of the order of the Mass: the part where you are carries an arrow and darker ink, never colour alone. */
function IndexRow({ part, i, active, onSelect, roomy = false }: { part: Part; i: number; roomy?: boolean } & IndexProps) {
	const here = i === active;
	return (
		<li className="break-inside-avoid">
			<button
				type="button"
				onClick={() => onSelect(i)}
				aria-current={here ? 'step' : undefined}
				className={cn(
					'flex w-full items-center gap-2 text-left hover:text-rubric hover:underline hover:decoration-dotted hover:underline-offset-4',
					roomy ? 'min-h-11 border-b text-lg' : 'py-0.5 text-base',
					here ? 'text-foreground' : 'text-muted-foreground'
				)}
			>
				<span className="flex w-3 shrink-0 justify-center">{here && <PixelIcon name="right" scale={1} />}</span>
				<span className="min-w-0 truncate">{part.title}</span>
			</button>
		</li>
	);
}

/** Under the picture on a computer: every part of the Mass, in order. */
function WhereYouAre({ parts, active, onSelect }: IndexProps) {
	return (
		<nav aria-label="The order of the Mass" className="flex flex-col gap-1">
			<p className="pl-5 text-sm text-rubric">The order of the Mass</p>
			<ol className="columns-2 gap-x-8">
				{parts.map((p, i) => (
					<IndexRow key={i} part={p} i={i} parts={parts} active={active} onSelect={onSelect} />
				))}
			</ol>
		</nav>
	);
}

/** On a phone: where you are in one button, which opens every part in a sheet. */
function IndexSheet({ parts, active, onSelect }: IndexProps) {
	const [open, setOpen] = useState(false);
	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger render={<Button type="button" variant="outline" className="h-11 w-full justify-between px-3.5 text-base text-foreground wide:hidden" />}>
				<span className="flex min-w-0 items-center gap-2">
					<span className="shrink-0 text-sm text-rubric tabular-nums">
						{active + 1} of {parts.length}
					</span>
					<span className="truncate">{parts[active].title}</span>
				</span>
				<PixelIcon name="down" scale={1} className="shrink-0 text-muted-foreground" />
			</SheetTrigger>
			<SheetContent side="right" showCloseButton={false} className="w-80 max-w-[86vw] gap-0 overflow-y-auto border-l-[3px] border-double border-gold bg-card">
				<div className="flex items-center justify-between py-1 pr-1 pl-6">
					<SheetTitle className="font-heading text-[1.625rem] font-normal text-rubric">Order of the Mass</SheetTitle>
					<Button variant="ghost" className="size-11 p-0" aria-label="Close" onClick={() => setOpen(false)}>
						<PixelIcon name="close" />
					</Button>
				</div>
				<nav aria-label="The order of the Mass" className="px-6 pt-2 pb-8">
					<ol className="flex flex-col">
						{parts.map((p, i) => (
							<IndexRow
								key={i}
								part={p}
								i={i}
								parts={parts}
								active={active}
								roomy
								onSelect={(n) => {
									onSelect(n);
									setOpen(false);
								}}
							/>
						))}
					</ol>
				</nav>
			</SheetContent>
		</Sheet>
	);
}

/** A choice drawn as the Rosary's choice of mysteries: joined buttons, the chosen one filled in. */
const CHOICE = 'h-10 px-3 text-base text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground';

// ——— The page ———

export default function MassOfTheDay({ loaderData }: Route.ComponentProps) {
	const { date, day: d, mass: m, art } = loaderData;
	const [params, setParams] = useSearchParams();
	const [lang, setLang] = useLang();
	const partTopRef = useRef<HTMLDivElement>(null);
	const backToDay = date === today() ? '/' : `/?date=${date}`;

	if (!m)
		return (
			<Notice
				title="Not in Oremus yet"
				text="The missal Oremus reads gives this day another feast’s Mass, so the day’s own Mass is left out until it has been checked."
				to={backToDay}
				action="Back to the day"
			/>
		);

	const massIndex = chosen(params.get('mass'), m.masses.length, mainMassIndex(m));
	const parts = massParts(m.masses[massIndex].parts);
	const active = chosen(params.get('part'), parts.length, 0);
	const part = parts[active];
	const prev = active > 0 ? parts[active - 1] : null;
	const next = active < parts.length - 1 ? parts[active + 1] : null;

	const setParam = (key: string, i: number, fallback: number) =>
		setParams(
			(p) => {
				if (i === fallback) p.delete(key);
				else p.set(key, String(i + 1));
				return p;
			},
			{ replace: true, preventScrollReset: true }
		);

	const goToPart = (i: number) => {
		setParam('part', i, 0);
		// Bring the new part's top into view if the reader had scrolled down a long one (the scroll stops below the header).
		requestAnimationFrame(() => {
			const el = partTopRef.current;
			const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0;
			if (el && el.getBoundingClientRect().top < headerH) el.scrollIntoView({ block: 'start' });
		});
	};

	/** Another of the day's Masses, at the same part where it has one (Christmas's three keep the same order). */
	const chooseMass = (i: number) => {
		const same = massParts(m.masses[i].parts).findIndex((p) => p.title === part.title);
		setParams(
			(p) => {
				if (i === mainMassIndex(m)) p.delete('mass');
				else p.set('mass', String(i + 1));
				if (same > 0) p.set('part', String(same + 1));
				else p.delete('part');
				return p;
			},
			{ replace: true, preventScrollReset: true }
		);
	};

	return (
		<main id="main" className="mx-auto grid max-w-[40rem] gap-x-14 px-4 pt-6 pb-20 sm:px-6 wide:max-w-6xl wide:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] wide:py-0">
			{/* Held still on a computer: the day's picture (or its feast), and under it where you are in the Mass. */}
			<div className="hidden wide:sticky wide:top-(--header-h) wide:flex wide:h-[calc(100dvh-var(--header-h))] wide:flex-col wide:gap-5 wide:py-5">
				<div className="flex min-h-0 flex-1 items-center [container-type:size]">
					{art ? <FramedPicture art={art} className="[--frame-h:calc(100cqh-5rem)]" /> : <FeastCard day={d} />}
				</div>
				<WhereYouAre parts={parts} active={active} onSelect={goToPart} />
			</div>

			<div className={cn('flex flex-col gap-6 wide:col-start-2 wide:py-8', lang !== 'both' && 'max-w-[64ch]')}>
				<header className="flex flex-col gap-4">
					<div>
						<p className="text-sm text-rubric lg:text-base">The Mass of the day</p>
						<h2 className="font-heading text-[2.125rem] leading-tight text-balance">{feastName(d)}</h2>
						{m.masses.length === 1 && (
							<p lang="la" className="text-muted-foreground italic">
								{m.title}
							</p>
						)}
					</div>
					<div className="flex flex-wrap items-center gap-x-6 gap-y-3">
						{m.masses.length > 1 && (
							<ToggleGroup aria-label="Which Mass" value={[String(massIndex)]} onValueChange={(v) => v[0] && chooseMass(Number(v[0]))} variant="outline" spacing={0}>
								{m.masses.map((x, i) => (
									<ToggleGroupItem key={i} value={String(i)} className={CHOICE}>
										{massName(x.name)}
									</ToggleGroupItem>
								))}
							</ToggleGroup>
						)}
						<ToggleGroup aria-label="Language" value={[lang]} onValueChange={(v) => v[0] && setLang(v[0] as Lang)} variant="outline" spacing={0}>
							{LANGS.map((l) => (
								<ToggleGroupItem key={l.value} value={l.value} aria-label={l.label} className={CHOICE}>
									{l.short ? (
										<>
											<span className="sm:hidden">{l.short}</span>
											<span className="hidden sm:inline">{l.label}</span>
										</>
									) : (
										l.label
									)}
								</ToggleGroupItem>
							))}
						</ToggleGroup>
					</div>
					<IndexSheet parts={parts} active={active} onSelect={goToPart} />
				</header>

				{/* The single part being read. */}
				<div ref={partTopRef} className="border-t pt-6">
					<section key={`${massIndex}-${active}`} aria-labelledby="part-title" className="flex flex-col gap-4">
						<h3 id="part-title" className="font-heading text-[1.75rem] leading-tight text-balance">
							{part.title}
						</h3>
						<PartText part={part} lang={lang} />
					</section>
				</div>

				{/* Steady Previous / Next at the foot of each part. */}
				<nav aria-label="Step through the Mass" className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
					{prev ? (
						<Button type="button" variant="outline" size="lg" onClick={() => goToPart(active - 1)} className="h-11 max-w-full min-w-0 gap-2 px-3.5 text-base text-foreground">
							<PixelIcon name="left" scale={1} className="shrink-0" />
							<span className="truncate">{prev.title}</span>
						</Button>
					) : (
						<Link to={backToDay} className="text-base text-muted-foreground underline decoration-dotted underline-offset-4 hover:text-rubric">
							Back to the day
						</Link>
					)}
					{next ? (
						<Button type="button" variant="default" size="lg" onClick={() => goToPart(active + 1)} className="ml-auto h-11 max-w-full min-w-0 gap-2 px-3.5 text-base">
							<span className="truncate">Next: {next.title}</span>
							<PixelIcon name="right" scale={1} className="shrink-0" />
						</Button>
					) : (
						<Link to={backToDay} className={cn(buttonVariants({ size: 'lg' }), 'ml-auto h-11 px-4 text-base')}>
							Back to the day
						</Link>
					)}
				</nav>
			</div>
		</main>
	);
}
