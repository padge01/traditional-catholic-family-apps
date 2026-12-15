import {
	IRISH_ROSARY_NOTE,
	LAMB_OF_GOD,
	LET_US_PRAY,
	LITANY_OPENING,
	rosaryPrayer,
	setName,
	type RosaryPrayerLine,
	type RosaryLanguage,
	ROSARY_SETS,
	buildScript,
	childLineFor,
	meditationFor,
	paintingForPart,
	resolvePart,
	rosaryParts,
	type AfterPrayer,
	type Bi,
	type Block,
	type Litany,
	type Mystery,
	type RosaryPart,
	type RosarySetId
} from '@oremus/content/rosary';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Artwork } from '~/components/artwork';
import { PixelIcon } from '~/components/pixel-icon';
import { RosaryAudio, type RosaryPlayer } from '~/components/rosary-audio';
import { Button, buttonVariants } from '~/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '~/components/ui/collapsible';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '~/components/ui/sheet';
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group';
import { day } from '~/lib/content';
import { dateFrom, today } from '~/lib/dates';
import { mysteriesFor } from '~/lib/liturgy';
import { pageScroller } from '~/lib/page-scroll';
import { rosaryRecordings, type TimedPrayer } from '~/lib/rosary-audio';
import { cn } from '~/lib/utils';
import type { Route } from './+types/rosary';

type Lang = keyof Bi;
const SETS: RosarySetId[] = ['joyful', 'sorrowful', 'glorious'];
const isSet = (s: string | null): s is RosarySetId => SETS.includes(s as RosarySetId);

/** Eastertide, when the Regina Caeli takes the Angelus's place: from Holy Saturday to the Saturday after Pentecost. */
const eastertide = (season: string, feast: string) => ['paschatis', 'ascensionis', 'pentecostes'].includes(season) || feast === 'Holy Saturday';

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
	const url = new URL(request.url);
	const date = dateFrom(url);
	const d = await day(date);
	if (!d) throw new Response('Not found', { status: 404 });
	const daySet = mysteriesFor(date, d.season).id;
	const asked = url.searchParams.get('set');
	const set = isSet(asked) ? asked : daySet;
	return { date, daySet, set, recordings: await rosaryRecordings(set), month: Number(date.slice(5, 7)), eastertide: eastertide(d.season, d.feast) };
}

export function HydrateFallback() {
	return <main id="main" className="min-h-[80dvh]" />;
}

export function meta({ loaderData }: Route.MetaArgs) {
	return [{ title: loaderData ? `${ROSARY_SETS[loaderData.set].name} · Oremus` : 'The Rosary · Oremus' }];
}

function useLang(): [RosaryLanguage, (language: RosaryLanguage) => void] {
	const [lang, setLang] = useState<RosaryLanguage>(() => {
		try {
			const kept = localStorage.getItem('rosary-lang');
			return kept === 'la' || kept === 'ga' ? kept : 'en';
		} catch {
			return 'en';
		}
	});
	return [
		lang,
		(l) => {
			setLang(l);
			try {
				localStorage.setItem('rosary-lang', l);
			} catch {
				/* not remembered */
			}
		}
	];
}

/** Bead counts per mystery set, remembered for this browser session so a reload keeps your place. */
function useBeads(date: string) {
	const key = `rosary-beads:${date}`;
	const [beads, setBeads] = useState<Record<string, number>>(() => {
		try {
			const raw = sessionStorage.getItem(key);
			return raw ? (JSON.parse(raw) as Record<string, number>) : {};
		} catch {
			return {};
		}
	});

	useEffect(() => {
		try {
			const raw = sessionStorage.getItem(key);
			setBeads(raw ? (JSON.parse(raw) as Record<string, number>) : {});
		} catch {
			setBeads({});
		}
	}, [key]);

	const update = (entryKey: string, next: number) => {
		setBeads((prev) => {
			const updated = { ...prev, [entryKey]: next };
			try {
				sessionStorage.setItem(key, JSON.stringify(updated));
			} catch {
				/* session only */
			}
			return updated;
		});
	};

	return [beads, update] as const;
}

// ——— How prayers are set ———

type Said = { role: 'V' | 'R' | 'all'; text: string; gap?: boolean; language?: RosaryLanguage };
const MARK = { V: '℣.', R: '℟.', all: '' } as const;

/**
 * Lines said in turn, as a missal prints them: the leader's part after ℣., everyone's answer after ℟., and a prayer said
 * together with no mark. Lines of one voice run on as one paragraph.
 */
function Lines({ lines, className }: { lines: Said[]; className?: string }) {
	const paras: Said[] = [];
	for (const l of lines) {
		const last = paras.at(-1);
		if (last && last.role === l.role && !l.gap) last.text += ` ${l.text}`;
		else paras.push({ ...l });
	}
	return (
		<div className={cn('flex flex-col gap-2', className)}>
			{paras.map((p, i) => (
				<p key={i} lang={p.language} className={cn(p.gap && i > 0 && 'mt-2')}>
					{p.role !== 'all' && <span className="mr-1.5 text-rubric">{MARK[p.role]}</span>}
					{p.text}
				</p>
			))}
		</div>
	);
}

const pairLines = (lines: { role: Said['role']; text: Bi; gap?: boolean }[], lang: Lang): Said[] => lines.map((l) => ({ role: l.role, text: l.text[lang], gap: l.gap }));

/** The first words of a prayer said before, so its full text need not be printed again. */
function incipit(lines: RosaryPrayerLine[]) {
	const first = lines[0].language === 'ga' ? lines[0].text.split(/[.;]/)[0] : lines[0].text;
	return first.replace(/[,;:.]?$/, '…');
}

/** A prayer's name: in the heading face as well as in rubric, so it stands apart by its shape and size, not only its colour. */
const NAME = 'font-heading text-[1.3125rem] leading-tight text-rubric';
const FOLLOW = 'scroll-mt-44 aria-[current=step]:outline-2 aria-[current=step]:outline-offset-4 aria-[current=step]:outline-rubric';

/** A prayer's name over its words. */
function Prayer({ name, note, children, id, current }: { name: string; note?: React.ReactNode; children: React.ReactNode; id?: string; current?: boolean }) {
	return (
		<div id={id} aria-current={current ? 'step' : undefined} className={cn('flex flex-col gap-2', FOLLOW)}>
			<p className="flex flex-wrap items-baseline gap-x-3">
				<span className={NAME}>{name}</span>
				{note && <span className="text-base text-muted-foreground">{note}</span>}
			</p>
			{children}
		</div>
	);
}

/**
 * A prayer said again in every decade, shown by its first words. Pressing the name or first words opens the whole
 * prayer in place; pressing the name again folds it away.
 */
function FoldedPrayer({ name, lines, children, current = false, unfold = current }: {
	name: string;
	lines: RosaryPrayerLine[];
	children?: React.ReactNode;
	current?: boolean;
	unfold?: boolean;
}) {
	const [manual, setManual] = useState<boolean>();
	const open = manual ?? unfold;
	return (
		<Collapsible open={open} onOpenChange={setManual} aria-current={current ? 'step' : undefined} className={cn('flex flex-col gap-2', FOLLOW)}>
			<p className="flex flex-wrap items-baseline gap-x-3">
				<CollapsibleTrigger className={cn(NAME, 'group/fold flex cursor-pointer items-center gap-2 hover:underline hover:decoration-dotted hover:underline-offset-4')}>
					{name}
					<PixelIcon name="right" className="transition-transform duration-150 group-data-panel-open/fold:rotate-90 motion-reduce:transition-none" />
					<span className="sr-only">{open ? ': fold the prayer away' : ': show the whole prayer'}</span>
				</CollapsibleTrigger>
			</p>
			{!open && (
				<p onClick={() => setManual(true)} className="w-fit cursor-pointer underline decoration-border decoration-dotted underline-offset-4 hover:text-rubric">
					<span lang={lines[0].language}>{incipit(lines)}</span>
				</p>
			)}
			<CollapsibleContent>
				<Lines lines={lines} />
			</CollapsibleContent>
			{children}
		</Collapsible>
	);
}

/**
 * The Hail Mary counter: a steady +1 button and a small Undo button beside a visual row of beads.
 * The buttons never move or change width, and progress is shown by both filled/hollow shape and count.
 */
function Beads({ count, label, said, onChange }: { count: number; label: string; said: number; onChange: (n: number) => void }) {
	const done = said >= count;
	return (
		<div role="group" aria-label={label} className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-md border bg-card/60 px-3.5 py-2.5">
			<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
				<div className="flex flex-wrap items-center gap-1.5" aria-hidden="true">
					{Array.from({ length: count }, (_, i) => i + 1).map((n) => (
						<span
							key={n}
							className={cn(
								'block size-4 rounded-full border-2 border-rubric/70',
								n <= said && 'border-rubric bg-rubric'
							)}
						/>
					))}
				</div>
				<span className="text-base text-muted-foreground tabular-nums" aria-live="polite">
					{said} of {count}
					{done && ' · Done'}
				</span>
			</div>
			<div className="flex items-center gap-2">
				<Button
					type="button"
					variant="default"
					size="lg"
					disabled={done}
					onClick={() => onChange(Math.min(count, said + 1))}
					aria-label={`Add one Hail Mary (${said} of ${count})`}
					className="h-10 min-w-18 px-4 text-base"
				>
					+1
				</Button>
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={said === 0}
					onClick={() => onChange(Math.max(0, said - 1))}
					aria-label="Undo last Hail Mary"
					className="h-10 px-3 text-base text-foreground"
				>
					Undo
				</Button>
			</div>
		</div>
	);
}

// ——— The paintings ———

const paintingSrc = (m: Mystery) => `${import.meta.env.BASE_URL}media/rosary/${m.art}`;

/** A mystery's painting in the gilded frame of the day's picture, with its painter and name under it. */
function Painting({ mystery, className, lazy = true, faded = false }: { mystery: Mystery; className?: string; lazy?: boolean; faded?: boolean }) {
	return (
		<figure
			style={{ '--ratio': mystery.w / mystery.h } as React.CSSProperties}
			className={cn('mx-auto flex w-[min(100%,calc(var(--frame-h)*var(--ratio)_+_1rem_+_6px))] flex-col gap-2', className)}
		>
			<div className={cn('border-[3px] border-double border-gold bg-card p-2 shadow-[3px_3px_0_var(--border)] transition-opacity duration-200 motion-reduce:transition-none', faded && 'opacity-55')}>
				<Artwork
					src={paintingSrc(mystery)}
					alt={mystery.title}
					width={mystery.w}
					height={mystery.h}
					loading={lazy ? 'lazy' : 'eager'}
					className="block h-auto w-full"
				/>
			</div>
			<figcaption className="text-sm text-muted-foreground wide:text-base">{mystery.artCredit}</figcaption>
		</figure>
	);
}

// ——— Step navigation (shared by desktop left column and phone sheet) ———

/** Inline bead status right beside a decade's name: (4/10) while praying, a checkmark once finished. */
function StepProgress({ part, said }: { part: RosaryPart; said: number }) {
	if (!('beads' in part) || said <= 0) return null;
	if (said >= part.beads) {
		return (
			<span className="inline-flex items-center text-rubric" title={`${part.beads} of ${part.beads} Hail Marys complete`}>
				<PixelIcon name="check" scale={1} />
				<span className="sr-only"> (complete)</span>
			</span>
		);
	}
	return (
		<span className="text-sm text-muted-foreground tabular-nums">
			({said}/{part.beads})
		</span>
	);
}

/**
 * Beside the painting on a computer: every part of the Rosary in chapel-card order.
 * The active part is marked with an arrow and darker ink (never colour alone); bead counts sit right beside their decade.
 */
function WhereYouAre({
	parts,
	activeId,
	said,
	onSelect
}: {
	parts: RosaryPart[];
	activeId: string;
	said: (id: string) => number;
	onSelect: (id: string) => void;
}) {
	const groups = [
		{ label: 'The Rosary', items: parts.filter((p) => p.group === 'rosary') },
		{ label: 'After the decades', items: parts.filter((p) => p.group === 'after') }
	];
	return (
		<nav aria-label="The order of the Rosary" className="grid grid-cols-2 gap-x-8">
			{groups.map((g) => (
				<div key={g.label} className="flex flex-col gap-1">
					<p className="pl-5 text-sm text-rubric">{g.label}</p>
					<ol className="flex flex-col">
						{g.items.map((p) => {
							const here = p.id === activeId;
							return (
								<li key={p.id}>
									<button
										type="button"
										onClick={() => onSelect(p.id)}
										aria-current={here ? 'step' : undefined}
										className={cn(
											'flex w-full items-center gap-2 py-0.5 text-left text-base hover:text-rubric hover:underline hover:decoration-dotted hover:underline-offset-4',
											here ? 'text-foreground' : 'text-muted-foreground'
										)}
									>
										<span className="flex w-3 shrink-0 justify-center">{here && <PixelIcon name="right" scale={1} />}</span>
										<span className="flex min-w-0 items-center gap-1.5">
											<span className="truncate">{p.label}</span>
											<StepProgress part={p} said={said(p.id)} />
										</span>
									</button>
								</li>
							);
						})}
					</ol>
				</div>
			))}
		</nav>
	);
}

/** Phone step bar: shows where you are in one compact button and opens the full order in a sheet with comfortable tap rows. */
function StepSheet({
	parts,
	activeIndex,
	activePart,
	said,
	onSelect
}: {
	parts: RosaryPart[];
	activeIndex: number;
	activePart: RosaryPart;
	said: (id: string) => number;
	onSelect: (id: string) => void;
}) {
	const [open, setOpen] = useState(false);
	const groups = [
		{ label: 'The Rosary', items: parts.filter((p) => p.group === 'rosary') },
		{ label: 'After the decades', items: parts.filter((p) => p.group === 'after') }
	];
	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger
				render={
					<Button
						type="button"
						variant="outline"
						className="h-11 w-full justify-between px-3.5 text-base text-foreground wide:hidden"
					/>
				}
			>
				<span className="flex min-w-0 items-center gap-2">
					<span className="shrink-0 text-sm text-rubric tabular-nums">
						{activeIndex + 1} of {parts.length}
					</span>
					<span className="truncate">{activePart.label}</span>
				</span>
				<PixelIcon name="down" scale={1} className="shrink-0 text-muted-foreground" />
			</SheetTrigger>
			<SheetContent side="right" showCloseButton={false} className="w-80 max-w-[86vw] gap-0 overflow-y-auto border-l-[3px] border-double border-gold bg-card">
				<div className="flex items-center justify-between py-1 pr-1 pl-6">
					<SheetTitle className="font-heading text-[1.625rem] font-normal text-rubric">Order of the Rosary</SheetTitle>
					<Button variant="ghost" className="size-11 p-0" aria-label="Close" onClick={() => setOpen(false)}>
						<PixelIcon name="close" />
					</Button>
				</div>
				<nav aria-label="The order of the Rosary" className="flex flex-col gap-5 px-6 pt-2 pb-8">
					{groups.map((g) => (
						<div key={g.label} className="flex flex-col">
							<p className="pb-1 text-sm text-rubric">{g.label}</p>
							<ol className="flex flex-col">
								{g.items.map((p) => {
									const here = p.id === activePart.id;
									return (
										<li key={p.id}>
											<button
												type="button"
												onClick={() => {
													onSelect(p.id);
													setOpen(false);
												}}
												aria-current={here ? 'step' : undefined}
												className={cn(
													'flex min-h-11 w-full items-center gap-2 border-b text-left text-lg',
													here ? 'text-foreground' : 'text-muted-foreground'
												)}
											>
												<span className="flex w-3 shrink-0 justify-center">{here && <PixelIcon name="right" scale={1} />}</span>
												<span className="flex min-w-0 items-center gap-2">
													<span>{p.label}</span>
													<StepProgress part={p} said={said(p.id)} />
												</span>
											</button>
										</li>
									);
								})}
							</ol>
						</div>
					))}
				</nav>
			</SheetContent>
		</Sheet>
	);
}

// ——— After the Hail Holy Queen ———

/** The litany: its opening, the invocations with the answer printed only where it changes, the Lamb of God, and its prayer. */
function LitanyText({ litany, lang }: { litany: Litany; lang: Lang }) {
	const calls = litany.calls.map((call, i) => ({ call, resp: i === 0 ? litany.resp : undefined }));
	const row = (r: { call: Bi; resp?: Bi }, i: number) => (
		<li key={i} className="break-inside-avoid py-0.5">
			{r.call[lang]}
			{r.resp && <span className="text-rubric"> {r.resp[lang]}</span>}
		</li>
	);
	return (
		<div lang={lang} className="flex flex-col gap-4">
			<ul className="flex flex-col gap-1">{LITANY_OPENING.map(row)}</ul>
			<ul className="flex flex-col gap-1 sm:block sm:columns-2 sm:gap-x-8">{calls.map(row)}</ul>
			<ul className="flex flex-col gap-1">
				{LAMB_OF_GOD.resps.map((resp, i) => (
					<li key={i}>
						{LAMB_OF_GOD.call[lang]} <span className="text-rubric">{resp[lang]}</span>
					</li>
				))}
			</ul>
			<Lines
				lines={[
					{ role: 'V', text: litany.versicle.v[lang] },
					{ role: 'R', text: litany.versicle.r[lang] }
				]}
			/>
			<p>
				<span className="text-rubric">{LET_US_PRAY[lang]}</span> {litany.collect[lang]}
			</p>
		</div>
	);
}

function BlockText({ block, lang }: { block: Block; lang: Lang }) {
	if (block.kind === 'lines') return <Lines lines={pairLines(block.lines, lang)} />;
	const lead = block.lead?.[lang];
	const text = block.text[lang];
	if (lead && text.startsWith(lead))
		return (
			<p>
				<span className="text-rubric">{lead}</span>
				{text.slice(lead.length)}
			</p>
		);
	return (
		<p>
			{lead && <span className="text-rubric">{lead} </span>}
			{text}
		</p>
	);
}

function AfterText({ prayer, lang }: { prayer: AfterPrayer; lang: Lang }) {
	if (prayer.litany) return <LitanyText litany={prayer.litany} lang={lang} />;
	return (
		<div lang={lang} className="flex flex-col gap-3">
			{prayer.pages.flat().map((b, i) => (
				<BlockText key={i} block={b} lang={lang} />
			))}
		</div>
	);
}

// ——— The page ———

const ORDINAL = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];

export default function Rosary({ loaderData }: Route.ComponentProps) {
	const { date, daySet, set: setId, month, eastertide: easter, recordings } = loaderData;
	const set = ROSARY_SETS[setId];
	const script = buildScript(set);
	const parts = rosaryParts(month, easter);
	const [language, setLang] = useLang();
	const [params, setParams] = useSearchParams();
	const [beads, updateBead] = useBeads(date);
	const partTopRef = useRef<HTMLDivElement>(null);
	const player = useRef<RosaryPlayer>(null);
	const [current, setCurrent] = useState<TimedPrayer>();

	const activePart = resolvePart(parts, params.get('step'));
	const activeIndex = parts.findIndex((p) => p.id === activePart.id);
	const prevPart = activeIndex > 0 ? parts[activeIndex - 1] : null;
	const nextPart = activeIndex < parts.length - 1 ? parts[activeIndex + 1] : null;

	const said = (id: string) => beads[`${setId}:${id}`] ?? 0;
	const setSaid = (id: string) => (count: number) => {
		player.current?.detach();
		updateBead(`${setId}:${id}`, count);
	};
	const following = current?.part === activePart.id ? current.kind : undefined;
	useEffect(() => {
		if (!following) return;
		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame(() => {
				const section = partTopRef.current;
				const scroller = pageScroller();
				if (!section || !scroller) return;
				const target = section.querySelector('[aria-current="step"]') ?? section;
				const header = parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0;
				const controls = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
				scroller.scrollBy({ top: target.getBoundingClientRect().top - header - controls });
			});
		});
		return () => cancelAnimationFrame(frame);
	}, [following, activePart.id]);
	const adjective = setId[0].toUpperCase() + setId.slice(1);

	const chooseSet = (next: RosarySetId) => {
		player.current?.detach();
		setParams(
			(p) => {
				if (date !== today()) p.set('date', date);
				if (next === daySet) p.delete('set');
				else p.set('set', next);
				return p;
			},
			{ replace: true, preventScrollReset: true }
		);
	};

	const goToPart = (id: string, fromRecording = false) => {
		if (!fromRecording) player.current?.jump(id);
		setParams(
			(p) => {
				if (date !== today()) p.set('date', date);
				if (id === parts[0].id) p.delete('step');
				else p.set('step', id);
				return p;
			},
			{ replace: true, preventScrollReset: true }
		);
		if (fromRecording) return;
		// Bring the new part into view if the reader had scrolled down a long prayer (like the Litany or Opening).
		requestAnimationFrame(() => {
			const el = partTopRef.current;
			if (!el) return;
			const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0;
			if (el.getBoundingClientRect().top < headerH) pageScroller()?.scrollBy({ top: el.getBoundingClientRect().top - headerH - 16 });
		});
	};

	function followPrayer(prayer?: TimedPrayer) {
		setCurrent(prayer);
		if (!prayer) return;
		if (prayer.part !== activePart.id) goToPart(prayer.part, true);
		if (said(prayer.part) !== prayer.said) updateBead(`${setId}:${prayer.part}`, prayer.said);
	}

	const { mysteryIndex, pastDecades } = paintingForPart(activePart);
	const shown = set.mysteries[mysteryIndex];
	const backToDay = date === today() ? '/' : `/?date=${date}`;

	return (
		<main id="main" className="mx-auto grid max-w-[40rem] gap-x-14 px-4 pt-6 pb-20 sm:px-6 wide:max-w-6xl wide:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] wide:py-0">
			{/* Held still on a computer: the painting of the active mystery, and under it where you are. */}
			<div className="hidden wide:sticky wide:top-(--header-h) wide:flex wide:h-[calc(100dvh-var(--header-h))] wide:flex-col wide:gap-5 wide:py-5">
				<div className="flex min-h-0 flex-1 items-center [container-type:size]">
					<Painting key={shown.art} mystery={shown} lazy={false} faded={pastDecades} className="[--frame-h:calc(100cqh-5rem)]" />
				</div>
				<WhereYouAre parts={parts} activeId={activePart.id} said={said} onSelect={goToPart} />
			</div>

			<div className="flex min-w-0 max-w-[64ch] flex-col gap-6 text-[1.125rem] leading-relaxed wide:col-start-2 wide:py-8">
				<header className="flex flex-col gap-4">
					<div>
						<h2 lang={language === 'ga' ? 'ga' : undefined} className="font-heading text-[2.125rem] leading-tight">
							{setName(set, language)}
						</h2>
						<p className="text-muted-foreground">
							{setId === daySet ? (
								'The mysteries of the day.'
							) : (
								<>
									The day’s are the{' '}
									<button type="button" className="text-foreground underline decoration-dotted underline-offset-4 hover:text-rubric" onClick={() => chooseSet(daySet)}>
										{ROSARY_SETS[daySet].name.replace(/^The /, '')}
									</button>
									.
								</>
							)}
						</p>
					</div>
					<div className="flex flex-wrap items-center gap-x-6 gap-y-3">
						<ToggleGroup
							aria-label="Mysteries"
							value={[setId]}
							onValueChange={(v) => v[0] && chooseSet(v[0] as RosarySetId)}
							variant="outline"
							spacing={0}
						>
							{SETS.map((s) => (
								<ToggleGroupItem
									key={s}
									value={s}
									className="h-10 px-3 text-base text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
								>
									{s[0].toUpperCase() + s.slice(1)}
								</ToggleGroupItem>
							))}
						</ToggleGroup>
						<ToggleGroup aria-label="Prayer language" value={[language]} onValueChange={values => values[0] && setLang(values[0] as RosaryLanguage)} variant="outline" spacing={0}>
							{Object.entries({ en: 'English', la: 'Latin', ga: 'Gaeilge' }).map(([value, label]) => (
								<ToggleGroupItem key={value} value={value} className="h-10 px-3 text-base text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">
									{label}
								</ToggleGroupItem>
							))}
						</ToggleGroup>
					</div>
					{language === 'ga' && <p className="text-base text-muted-foreground">{IRISH_ROSARY_NOTE}</p>}
					<StepSheet parts={parts} activeIndex={activeIndex} activePart={activePart} said={said} onSelect={goToPart} />
				</header>
				{recordings.length > 0 && !('prayer' in activePart) && (
					<RosaryAudio
						key={`${date}:${setId}`}
						ref={player}
						recordings={recordings}
						part={activePart.id}
						said={said(activePart.id)}
						onPrayer={followPrayer}
						onLanguage={setLang}
					/>
				)}

				{/* The single active part of the Rosary. */}
				<div ref={partTopRef} className="scroll-mt-44 border-t pt-6">
					{activePart.id === 'opening' && (
						<section id="opening" aria-labelledby="part-title" className="flex flex-col gap-5">
							<h3 id="part-title" className="font-heading text-[1.75rem] leading-tight text-balance">
								The opening prayers
							</h3>
							<p className="text-rubric italic">The Most Holy Rosary of the Blessed Virgin Mary.</p>
							<Prayer name="Sign of the Cross" current={following === 'sign'}>
								<Lines lines={rosaryPrayer('sign', language)} />
							</Prayer>
							<Prayer name="Apostles’ Creed" id="creed" current={following === 'creed'}>
								<Lines lines={rosaryPrayer('creed', language)} />
							</Prayer>
							<Prayer name="Our Father" current={following === 'of'}>
								<Lines lines={rosaryPrayer('ourFather', language)} />
							</Prayer>
							<Prayer name="Three Hail Marys" note="for faith, hope and charity" current={following === 'hm'}>
								<Lines lines={rosaryPrayer('hailMary', language)} />
								<Beads count={3} label="The three Hail Marys" said={said('opening')} onChange={setSaid('opening')} />
							</Prayer>
							<Prayer name="Glory Be" current={following === 'gb'}>
								<Lines lines={rosaryPrayer('gloryBe', language)} />
							</Prayer>
						</section>
					)}

					{'mysteryIndex' in activePart && (() => {
						const i = activePart.mysteryIndex;
						const m = set.mysteries[i];
						const announce = script.find((s) => s.id === `m${i + 1}:of`)!.lines[0];
						const meditation = meditationFor(setId, i, date);
						return (
							<section key={`${setId}-${activePart.id}`} id={activePart.id} aria-labelledby="part-title" className="flex flex-col gap-5">
								<h3 id="part-title" lang={language === 'en' ? undefined : language} className="font-heading text-[1.75rem] leading-tight text-balance">
									{language === 'en' ? `The ${ORDINAL[i]} ${adjective} Mystery: ${m.title.replace(/^The /, '')}` : announce[language]}
								</h3>
								<div className="-mt-3 flex flex-col gap-1">
									<p>
										<span className="text-rubric">Fruit of the mystery: </span>
										{m.fruit}
									</p>
									<p className="text-muted-foreground italic">{m.verse}</p>
								</div>
								<Painting mystery={m} className="[--frame-h:52dvh] wide:hidden" />
								<p>
									<span className="text-rubric">Meditation: </span>
									{meditation.text}
									{meditation.ref && <span className="text-muted-foreground"> ({meditation.ref})</span>}
								</p>
								<p className="text-[1.0625rem]">
									<span className="text-rubric">For the children: </span>
									{childLineFor(setId, i, date)} {m.lookFor}
								</p>
								<FoldedPrayer name="Our Father" lines={rosaryPrayer('ourFather', language)} current={following === 'of'} />
								<FoldedPrayer name="Ten Hail Marys" lines={rosaryPrayer('hailMary', language)} current={following === 'hm'}>
									<Beads count={10} label={`The ${ORDINAL[i].toLowerCase()} decade`} said={said(activePart.id)} onChange={setSaid(activePart.id)} />
								</FoldedPrayer>
								<div aria-current={following === 'gb' ? 'step' : undefined} className={cn('flex flex-col gap-5', FOLLOW)}>
									<FoldedPrayer name="Glory Be" lines={rosaryPrayer('gloryBe', language)} unfold={following === 'gb'} />
									{i === 0 ? (
										<Prayer name="O my Jesus" note="the prayer of Fatima">
											<Lines lines={rosaryPrayer('fatima', language)} />
										</Prayer>
									) : (
										<FoldedPrayer name="O my Jesus" lines={rosaryPrayer('fatima', language)} unfold={following === 'gb'} />
									)}
								</div>
							</section>
						);
					})()}

					{activePart.id === 'salve' && (
						<section id="salve" aria-labelledby="part-title" className="flex flex-col gap-5">
							<h3 id="part-title" className="font-heading text-[1.75rem] leading-tight text-balance">
								Hail Holy Queen
							</h3>
							<div aria-current={following === 'salve' ? 'step' : undefined} className={FOLLOW}><Lines lines={rosaryPrayer('salveRegina', language)} /></div>
							<div aria-current={following === 'prayer' ? 'step' : undefined} className={FOLLOW}><Lines lines={rosaryPrayer('closing', language)} /></div>
						</section>
					)}

					{'prayer' in activePart && (
						<section id={activePart.id} aria-labelledby="part-title" className="flex flex-col gap-5">
							<div>
								<h3 id="part-title" lang={activePart.prayer.litany && language !== 'en' ? language : undefined} className="font-heading text-[1.75rem] leading-tight text-balance">
									{activePart.prayer.litany ? activePart.prayer.litany.title[language] : activePart.prayer.title}
								</h3>
								{activePart.note && <p className="mt-1 text-base text-muted-foreground">{activePart.note}</p>}
							</div>
							<AfterText prayer={activePart.prayer} lang={language} />
						</section>
					)}
				</div>

				{/* Steady Previous / Next step bar at the foot of each part. */}
				<nav aria-label="Step through the Rosary" className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
					{prevPart ? (
						<Button type="button" variant="outline" size="lg" onClick={() => goToPart(prevPart.id)} className="h-11 max-w-full min-w-0 gap-2 px-3.5 text-base text-foreground">
							<PixelIcon name="left" scale={1} className="shrink-0" />
							<span className="truncate">{prevPart.label}</span>
						</Button>
					) : (
						<Link to={backToDay} className="text-base text-muted-foreground underline decoration-dotted underline-offset-4 hover:text-rubric">
							Back to the day
						</Link>
					)}

					{nextPart ? (
						<Button type="button" variant="default" size="lg" onClick={() => goToPart(nextPart.id)} className="ml-auto h-11 max-w-full min-w-0 gap-2 px-3.5 text-base">
							<span className="truncate">Next: {nextPart.label}</span>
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
