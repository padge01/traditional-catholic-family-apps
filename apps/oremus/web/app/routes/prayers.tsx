import {
	PRAYER_CATEGORIES,
	prayersForSeason,
	prayersInCategory,
	type FamilyPrayer,
	type PrayerCategory
} from '@oremus/content/prayers';
import type { Lang } from '@oremus/content/rosary';
import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Initial } from '~/components/missal-text';
import { PixelIcon } from '~/components/pixel-icon';
import { Button, buttonVariants } from '~/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '~/components/ui/dialog';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '~/components/ui/sheet';
import { Switch } from '~/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group';
import { day } from '~/lib/content';
import { dateFrom, today } from '~/lib/dates';
import { cn } from '~/lib/utils';
import type { Route } from './+types/prayers';

type CategoryFilter = 'all' | PrayerCategory;

const isCategory = (v: string | null): v is CategoryFilter =>
	v != null && PRAYER_CATEGORIES.some((c) => c.id === v);

export async function clientLoader({ request }: Route.ClientLoaderArgs) {
	const url = new URL(request.url);
	const date = dateFrom(url);
	const d = await day(date);
	const season = d?.season ?? 'tempus';
	const prayers = prayersForSeason(season);
	const askedCategory = url.searchParams.get('category');
	const category: CategoryFilter = isCategory(askedCategory) ? askedCategory : 'all';
	const filtered = prayersInCategory(prayers, category);
	const askedId = url.searchParams.get('id');
	const activeId = filtered.some((p) => p.id === askedId) ? askedId! : filtered[0].id;
	return { date, season, category, activeId };
}

export function HydrateFallback() {
	return <main id="main" className="min-h-[80dvh]" />;
}

export function meta({ loaderData }: Route.MetaArgs) {
	if (!loaderData) return [{ title: 'Prayers · Oremus' }];
	const prayers = prayersForSeason(loaderData.season);
	const found = prayers.find((p) => p.id === loaderData.activeId);
	return [{ title: found ? `${found.title} · Prayers · Oremus` : 'Prayers · Oremus' }];
}

const paintingSrc = (p: FamilyPrayer) => `${import.meta.env.BASE_URL}media/${p.art}`;

function Painting({
	prayer,
	className,
	lazy = true,
	caption = true
}: {
	prayer: FamilyPrayer;
	className?: string;
	lazy?: boolean;
	caption?: boolean;
}) {
	const [open, setOpen] = useState(false);
	const src = paintingSrc(prayer);
	return (
		<figure
			style={{ '--ratio': prayer.w / prayer.h } as React.CSSProperties}
			className={cn('mx-auto flex w-[min(100%,calc(var(--frame-h)*var(--ratio)_+_1rem_+_6px))] flex-col gap-2', className)}
		>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogTrigger
					render={
						<button
							type="button"
							className="block w-full cursor-zoom-in border-[3px] border-double border-gold bg-card p-2 shadow-[3px_3px_0_var(--border)]"
						/>
					}
					aria-label={`${prayer.title}: see painting full screen`}
				>
					<img
						src={src}
						alt={prayer.title}
						width={prayer.w}
						height={prayer.h}
						loading={lazy ? 'lazy' : 'eager'}
						className="block h-auto w-full"
					/>
				</DialogTrigger>
				<DialogContent
					showCloseButton={false}
					onClick={(e) => (e.target as HTMLElement).dataset.backdrop !== undefined && setOpen(false)}
					data-backdrop=""
					className="dark inset-0 block h-dvh w-screen max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none bg-black p-0 text-foreground ring-0 sm:max-w-none"
				>
					<div
						data-backdrop=""
						className="flex min-h-full flex-col items-center gap-6 px-4 pt-14 pb-10 md:flex-row md:justify-center md:gap-10 md:p-10"
					>
						<img
							src={src}
							alt={prayer.title}
							width={prayer.w}
							height={prayer.h}
							className="max-h-[62dvh] w-auto max-w-full object-contain md:max-h-[calc(100dvh-5rem)] md:max-w-[calc(100%-26rem)]"
						/>
						<div className="flex w-full max-w-[60ch] flex-col gap-3 md:w-96 md:shrink-0">
							<p className="text-sm text-rubric">{prayer.when}</p>
							<DialogTitle className="font-heading text-[1.875rem] leading-[1.05] font-normal text-balance">
								{prayer.title}
							</DialogTitle>
							<p className="text-[0.9375rem] leading-snug text-muted-foreground">{prayer.artCredit}</p>
							<p className="border-y py-3 text-[1.0625rem] leading-relaxed">{prayer.note}</p>
						</div>
					</div>
					<DialogClose
						render={<Button variant="ghost" className="absolute top-2 right-2 size-11 p-0 hover:bg-white/10" aria-label="Close" />}
					>
						<PixelIcon name="close" />
					</DialogClose>
				</DialogContent>
			</Dialog>
			{caption && <figcaption className="text-sm text-muted-foreground">{prayer.artCredit}</figcaption>}
		</figure>
	);
}

function PrayerRow({
	prayer,
	activeId,
	onSelect,
	roomy = false
}: {
	prayer: FamilyPrayer;
	activeId: string;
	onSelect: (id: string) => void;
	roomy?: boolean;
}) {
	const here = prayer.id === activeId;
	return (
		<li className="break-inside-avoid">
			<button
				type="button"
				onClick={() => onSelect(prayer.id)}
				aria-current={here ? 'step' : undefined}
				title={roomy ? undefined : prayer.title}
				className={cn(
					'flex w-full items-center gap-2 text-left hover:text-rubric hover:underline hover:decoration-dotted hover:underline-offset-4',
					roomy ? 'min-h-11 border-b text-lg' : 'py-px text-sm leading-snug',
					here ? 'text-foreground' : 'text-muted-foreground'
				)}
			>
				<span className="flex w-3 shrink-0 justify-center">{here && <PixelIcon name="right" scale={1} />}</span>
				<span className={cn('min-w-0 flex-1', !roomy && 'truncate')}>{prayer.title}</span>
			</button>
		</li>
	);
}

function AllPrayers({
	prayers,
	activeId,
	onSelect
}: {
	prayers: FamilyPrayer[];
	activeId: string;
	onSelect: (id: string) => void;
}) {
	return (
		<nav aria-label="Prayers in this section" className="hidden flex-col gap-1 tall:flex">
			<p className="pl-5 text-sm text-rubric">
				{prayers.length} {prayers.length === 1 ? 'prayer' : 'prayers'}
			</p>
			<ol className="columns-2 gap-x-6">
				{prayers.map((p) => (
					<PrayerRow key={p.id} prayer={p} activeId={activeId} onSelect={onSelect} />
				))}
			</ol>
		</nav>
	);
}

function PrayerSheet({
	prayers,
	active,
	onSelect
}: {
	prayers: FamilyPrayer[];
	active: FamilyPrayer;
	onSelect: (id: string) => void;
}) {
	const [open, setOpen] = useState(false);
	const idx = prayers.findIndex((p) => p.id === active.id);
	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger
				render={
					<Button
						type="button"
						variant="outline"
						className="h-11 w-full justify-between px-3.5 text-base text-foreground tall:hidden"
					/>
				}
			>
				<span className="flex min-w-0 items-center gap-2">
					<span className="shrink-0 text-sm text-rubric tabular-nums">
						{idx + 1} of {prayers.length}
					</span>
					<span className="truncate">{active.title}</span>
				</span>
				<PixelIcon name="down" scale={1} className="shrink-0 text-muted-foreground" />
			</SheetTrigger>
			<SheetContent
				side="right"
				showCloseButton={false}
				className="w-80 max-w-[86vw] gap-0 overflow-y-auto border-l-[3px] border-double border-gold bg-card"
			>
				<div className="flex items-center justify-between py-1 pr-1 pl-6">
					<SheetTitle className="font-heading text-[1.625rem] font-normal text-rubric">Prayers</SheetTitle>
					<Button variant="ghost" className="size-11 p-0" aria-label="Close" onClick={() => setOpen(false)}>
						<PixelIcon name="close" />
					</Button>
				</div>
				<nav aria-label="All prayers" className="px-6 pt-2 pb-8">
					<ol className="flex flex-col">
						{prayers.map((p) => (
							<PrayerRow
								key={p.id}
								prayer={p}
								activeId={active.id}
								roomy
								onSelect={(id) => {
									onSelect(id);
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

function PrayerWords({ text, lang }: { text: string; lang: Lang }) {
	const stanzas = text
		.trim()
		.split(/\n{2,}/)
		.map((s) => s.trim())
		.filter(Boolean);

	return (
		<div lang={lang} className="flex flex-col gap-4 border-l-2 border-gold pl-4 text-[1.1875rem] leading-[1.7] text-pretty">
			{stanzas.map((stanza, sIdx) => {
				const lines = stanza.split('\n');
				const hasVersicle = lines.some((l) => /^[VR]\.\s/.test(l));
				const hasLabel = /^(Act of [^:]+:|Actus [^:]+:|Let us pray\.|Orémus\.)$/.test(lines[0] ?? '');
				if (sIdx === 0 && !hasVersicle && !hasLabel) {
					return (
						<p key={sIdx} className="flow-root whitespace-pre-line">
							<Initial text={stanza} />
						</p>
					);
				}
				return (
					<div key={sIdx} className="flex flex-col gap-0.5">
						{lines.map((line, i) => {
							if (/^V\.\s/.test(line)) {
								return (
									<p key={i}>
										<span className="text-rubric">℣. </span>
										{line.slice(3)}
									</p>
								);
							}
							if (/^R\.\s/.test(line)) {
								return (
									<p key={i}>
										<span className="text-rubric">℟. </span>
										{line.slice(3)}
									</p>
								);
							}
							if (/^(Act of [^:]+:|Actus [^:]+:|Let us pray\.|Orémus\.)$/.test(line)) {
								return (
									<p key={i} className="text-base text-rubric">
										{line}
									</p>
								);
							}
							return <p key={i}>{line}</p>;
						})}
					</div>
				);
			})}
		</div>
	);
}

export default function Prayers({ loaderData }: Route.ComponentProps) {
	const { date, season, category, activeId } = loaderData;
	const [, setParams] = useSearchParams();
	const [lang, setLang] = useState<Lang>('en');
	const topRef = useRef<HTMLDivElement>(null);

	const seasonPrayers = prayersForSeason(season);
	const visible = prayersInCategory(seasonPrayers, category);
	const activeIdx = Math.max(
		0,
		visible.findIndex((p) => p.id === activeId)
	);
	const active = visible[activeIdx] ?? visible[0];
	const prev = visible[(activeIdx - 1 + visible.length) % visible.length];
	const next = visible[(activeIdx + 1) % visible.length];
	const backToDay = date === today() ? '/' : `/?date=${date}`;

	const scrollToTopIfNeeded = () => {
		requestAnimationFrame(() => {
			const el = topRef.current;
			const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0;
			if (el && el.getBoundingClientRect().top < headerH) el.scrollIntoView({ block: 'start' });
		});
	};

	const goToPrayer = (id: string) => {
		setParams(
			(p) => {
				if (id === visible[0].id) p.delete('id');
				else p.set('id', id);
				return p;
			},
			{ replace: true, preventScrollReset: true }
		);
		scrollToTopIfNeeded();
	};

	const chooseCategory = (nextCat: CategoryFilter) => {
		const nextVisible = prayersInCategory(seasonPrayers, nextCat);
		setParams(
			(p) => {
				if (nextCat === 'all') p.delete('category');
				else p.set('category', nextCat);
				if (!nextVisible.some((x) => x.id === active.id)) {
					p.delete('id');
				}
				return p;
			},
			{ replace: true, preventScrollReset: true }
		);
	};

	return (
		<main
			id="main"
			className="mx-auto grid max-w-[40rem] gap-x-14 px-4 pt-6 pb-20 sm:px-6 wide:max-w-6xl wide:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] wide:py-0"
		>
			<div className="hidden wide:sticky wide:top-(--header-h) wide:flex wide:h-[calc(100dvh-var(--header-h))] wide:flex-col wide:gap-5 wide:py-5">
				<div className="flex min-h-0 flex-1 items-center [container-type:size]">
					<Painting key={active.art} prayer={active} lazy={false} caption={false} className="[--frame-h:calc(100cqh-1.5rem)]" />
				</div>
				<AllPrayers prayers={visible} activeId={active.id} onSelect={goToPrayer} />
			</div>

			<div ref={topRef} className="flex min-w-0 max-w-[64ch] flex-col gap-6 text-[1.125rem] leading-relaxed wide:col-start-2 wide:py-8">
				<header className="flex flex-col gap-4">
					<div>
						<p className="text-sm text-rubric lg:text-base">{active.when}</p>
						<h2 className="font-heading text-[2.125rem] leading-tight text-balance">{active.title}</h2>
						{active.seasonNote && <p className="mt-1 text-sm text-rubric">{active.seasonNote}</p>}
					</div>

					<div className="flex flex-wrap items-center justify-between gap-3">
						<ToggleGroup
							aria-label="Prayer category"
							value={[category]}
							onValueChange={(v) => v[0] && chooseCategory(v[0] as CategoryFilter)}
							variant="outline"
							spacing={0}
							className="flex-wrap"
						>
							{PRAYER_CATEGORIES.map((c) => (
								<ToggleGroupItem
									key={c.id}
									value={c.id}
									className="h-9 px-2.5 text-sm text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
								>
									{c.id === 'all' ? 'All' : c.label}
								</ToggleGroupItem>
							))}
						</ToggleGroup>

						<label className="flex items-center gap-2.5 text-base">
							<Switch checked={lang === 'la'} onCheckedChange={(on) => setLang(on ? 'la' : 'en')} />
							Latin
						</label>
					</div>

					<PrayerSheet prayers={visible} active={active} onSelect={goToPrayer} />
				</header>

				<section key={`${active.id}-${lang}`} aria-labelledby="prayer-title" className="flex flex-col gap-5 border-t pt-6">
					<h3 id="prayer-title" className="sr-only">
						{active.title}
					</h3>
					<Painting key={active.art} prayer={active} className="[--frame-h:48dvh] wide:hidden" />
					<p className="text-base text-muted-foreground">{active.note}</p>
					<PrayerWords text={active[lang]} lang={lang} />
					<p className="-mt-1 hidden text-base text-muted-foreground wide:block">{active.artCredit}</p>
				</section>

				<nav aria-label="Step through the prayers" className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
					<Button
						type="button"
						variant="outline"
						size="lg"
						onClick={() => goToPrayer(prev.id)}
						aria-label={`Previous: ${prev.title}`}
						className="h-11 max-w-full min-w-0 gap-2 px-3.5 text-base text-foreground"
					>
						<PixelIcon name="left" scale={1} className="shrink-0" />
						<span className="truncate">{prev.title}</span>
					</Button>
					<Button
						type="button"
						variant="default"
						size="lg"
						onClick={() => goToPrayer(next.id)}
						className="ml-auto h-11 max-w-full min-w-0 gap-2 px-3.5 text-base"
					>
						<span className="truncate">Next: {next.title}</span>
						<PixelIcon name="right" scale={1} className="shrink-0" />
					</Button>
				</nav>
				<Link
					to={backToDay}
					className={cn(buttonVariants({ variant: 'link' }), '-mt-2 h-auto w-fit p-0 text-base text-muted-foreground hover:text-rubric')}
				>
					Back to the day
				</Link>
			</div>
		</main>
	);
}
