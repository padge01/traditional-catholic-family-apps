import {
	PRAYER_CATEGORIES,
	PRAYER_LANGUAGES,
	prayerReading,
	prayerStanzas,
	prayersForSeason,
	prayersInCategory,
	type FamilyPrayer,
	type IrishCredit,
	type PrayerCategory,
	type PrayerLanguage
} from '@oremus/content/prayers';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Initial } from '~/components/missal-text';
import { Artwork } from '~/components/artwork';
import { PixelIcon } from '~/components/pixel-icon';
import { PrayerSoundButton } from '~/components/prayer-sound';
import { Button, buttonVariants } from '~/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '~/components/ui/dialog';
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group';
import { day } from '~/lib/content';
import { dateFrom, today } from '~/lib/dates';
import { TO_TOP } from '~/lib/page-scroll';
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
	const askedId = url.searchParams.get('id');
	const activeId = askedId && prayers.some((p) => p.id === askedId) ? askedId : null;
	return { date, season, category, activeId };
}

export function HydrateFallback() {
	return <main id="main" className="min-h-[80dvh]" />;
}

export function meta({ loaderData }: Route.MetaArgs) {
	if (!loaderData?.activeId) return [{ title: 'Daily Prayers · Oremus' }];
	const found = prayersForSeason(loaderData.season).find((p) => p.id === loaderData.activeId);
	return [{ title: found ? `${found.title} · Daily Prayers · Oremus` : 'Daily Prayers · Oremus' }];
}

const paintingSrc = (p: FamilyPrayer) => `${import.meta.env.BASE_URL}media/${p.art}`;

function prayerUrl({
	date,
	category,
	id
}: {
	date: string;
	category: CategoryFilter;
	id?: string | null;
}) {
	const params = new URLSearchParams();
	if (date !== today()) params.set('date', date);
	if (category !== 'all') params.set('category', category);
	if (id) params.set('id', id);
	const qs = params.toString();
	return qs ? `/prayers?${qs}` : '/prayers';
}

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
					<Artwork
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
						<Artwork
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

function PrayerWords({ text, lang }: { text: string; lang: PrayerLanguage }) {
	const stanzas = prayerStanzas(text);

	return (
		<div lang={lang} className="flex flex-col gap-4 border-l-2 border-gold pl-4 text-[1.1875rem] leading-[1.7] text-pretty">
			{stanzas.map((lines, sIdx) => {
				const plainOnly = lines.every((l) => l.kind === 'text');
				if (sIdx === 0 && plainOnly) {
					return (
						<p key={sIdx} className="flow-root whitespace-pre-line">
							<Initial text={lines.map((l) => l.text).join('\n')} />
						</p>
					);
				}
				return (
					<div key={sIdx} className="flex flex-col gap-0.5">
						{lines.map((line, i) => {
							if (line.kind === 'versicle') {
								return (
									<p key={i}>
										<span className="text-rubric">℣. </span>
										{line.text}
									</p>
								);
							}
							if (line.kind === 'response') {
								return (
									<p key={i}>
										<span className="text-rubric">℟. </span>
										{line.text}
									</p>
								);
							}
							if (line.kind === 'label') {
								return (
									<p key={i} className="text-base text-rubric">
										{line.text}
									</p>
								);
							}
							return <p key={i}>{line.text}</p>;
						})}
					</div>
				);
			})}
		</div>
	);
}

/** Where a prayer's Irish comes from, with the printed book linked where it can be opened. */
function IrishSource({ credit }: { credit: IrishCredit }) {
	const [before, after] = credit.name && credit.url ? credit.text.split(credit.name) : [credit.text];
	return (
		<p className="text-sm text-muted-foreground">
			{before}
			{after !== undefined && (
				<>
					<a href={credit.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
						{credit.name}
					</a>
					{after}
				</>
			)}
		</p>
	);
}

export default function Prayers({ loaderData }: Route.ComponentProps) {
	const { date, season, category, activeId } = loaderData;
	const [, setParams] = useSearchParams();
	const [lang, setLang] = useState<PrayerLanguage>('en');

	const seasonPrayers = prayersForSeason(season);
	const visible = prayersInCategory(seasonPrayers, category);
	const active = activeId ? seasonPrayers.find((p) => p.id === activeId) ?? null : null;
	const reading = active && prayerReading(active, lang);
	const languagePicker = (
		<ToggleGroup
			aria-label="Prayer language"
			value={[reading?.language ?? lang]}
			onValueChange={([value]) => {
				if (value) setLang(value as PrayerLanguage);
				else if (reading?.notice) setLang('en');
			}}
			variant="outline"
			spacing={0}
		>
			{(reading?.options ?? PRAYER_LANGUAGES).map(({ value, label }) => (
				<ToggleGroupItem
					key={value}
					value={value}
					className="text-sm text-muted-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
				>
					{label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);

	const chooseCategory = (nextCat: CategoryFilter) => {
		setParams(
			(p) => {
				if (nextCat === 'all') p.delete('category');
				else p.set('category', nextCat);
				p.delete('id');
				return p;
			},
			{ replace: true, preventScrollReset: true }
		);
	};

	// ——— Browse View: Visual picture-card library under the normal SiteHeader ———
	if (!active || !reading) {
		return (
			<main id="main" className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pt-6 pb-20 sm:px-6 wide:py-8">
				<header className="flex flex-col gap-3 border-b pb-4">
					<div className="flex flex-wrap items-baseline justify-between gap-2">
						<h2 className="font-heading text-[2rem] leading-tight sm:text-[2.25rem]">Daily Prayers</h2>
						<p className="text-base text-muted-foreground">
							{visible.length} {visible.length === 1 ? 'prayer' : 'prayers'}
						</p>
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
									{c.label}
								</ToggleGroupItem>
							))}
						</ToggleGroup>

						{languagePicker}
					</div>
				</header>

				<section aria-label="Prayers" className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 wide:grid-cols-5 wide:gap-4">
					{visible.map((p) => (
						<Link
							key={p.id}
							to={prayerUrl({ date, category, id: p.id })}
							className="group flex flex-col gap-2 border border-border bg-card p-2 transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
						>
							<span className="block aspect-[4/3] w-full overflow-hidden border border-gold/60 bg-background">
								<Artwork
									src={paintingSrc(p)}
									alt=""
									width={p.w}
									height={p.h}
									loading="lazy"
									className="size-full object-cover object-[center_20%]"
								/>
							</span>
							<span className="flex flex-col gap-0.5 px-0.5 pb-0.5">
								<strong className="font-heading text-[1.25rem] leading-tight font-normal text-foreground group-hover:text-rubric">
									{p.title}
								</strong>
								<span className="text-sm text-muted-foreground">{p.when}</span>
								{lang === 'ga' && <span className="text-sm text-rubric">{p.ga ? 'Gaeilge' : 'English & Latin'}</span>}
							</span>
						</Link>
					))}
				</section>
			</main>
		);
	}

	// ——— Open Prayer View: Full painting + text, with ← All Prayers returning to the picture browser ———
	const navList = visible.some((p) => p.id === active.id) ? visible : seasonPrayers;
	const activeIdx = navList.findIndex((p) => p.id === active.id);
	const prev = navList[(activeIdx - 1 + navList.length) % navList.length];
	const next = navList[(activeIdx + 1) % navList.length];
	const backToGrid = prayerUrl({ date, category });

	return (
		<main
			id="main"
			className="mx-auto grid max-w-[40rem] gap-x-14 px-4 pt-6 pb-20 sm:px-6 wide:max-w-6xl wide:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] wide:py-0"
		>
			<div className="hidden wide:sticky wide:top-(--header-h) wide:flex wide:h-[calc(100dvh-var(--header-h))] wide:flex-col wide:justify-center wide:py-6">
				<div className="flex min-h-0 flex-1 items-center [container-type:size]">
					<Painting key={active.art} prayer={active} lazy={false} caption={false} className="[--frame-h:calc(100cqh-1.5rem)]" />
				</div>
			</div>

			<div className="flex min-w-0 max-w-[64ch] flex-col gap-6 text-[1.125rem] leading-relaxed wide:col-start-2 wide:py-8">
				<header className="flex flex-col gap-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<Link
							to={backToGrid}
							className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-10 gap-2 px-3 text-base text-foreground')}
						>
							<PixelIcon name="left" scale={1} className="shrink-0" />
							All Prayers
						</Link>

						{languagePicker}
					</div>

					<div>
						<p className="text-sm text-rubric lg:text-base">{active.when}</p>
						<h2 className="font-heading text-[2.125rem] leading-tight text-balance">{active.title}</h2>
						{active.seasonNote && <p className="mt-1 text-sm text-rubric">{active.seasonNote}</p>}
					</div>
				</header>

				<section key={active.id} aria-labelledby="prayer-title" className="flex flex-col gap-5 border-t pt-6">
					<h3 id="prayer-title" className="sr-only">
						{active.title}
					</h3>
					<Painting key={active.art} prayer={active} className="[--frame-h:48dvh] wide:hidden" />
					<p className="text-base text-muted-foreground">{active.note}</p>
					{active.sound && <PrayerSoundButton key={active.id} sound={active.sound} />}
					{reading.notice && <p className="text-base text-rubric">{reading.notice}</p>}
					<PrayerWords key={reading.language} text={reading.text} lang={reading.language} />
					{reading.irish && <IrishSource credit={reading.irish.credit} />}
					<p className="-mt-1 hidden text-base text-muted-foreground wide:block">{active.artCredit}</p>
					{active.sound && <p className="-mt-3 text-sm text-muted-foreground">{active.sound.credit}</p>}
				</section>

				<nav aria-label="Step through the prayers" className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
					<Link
						to={prayerUrl({ date, category, id: prev.id })}
						replace
						state={TO_TOP}
						aria-label={`Previous: ${prev.title}`}
						className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-11 max-w-full min-w-0 gap-2 px-3.5 text-base text-foreground')}
					>
						<PixelIcon name="left" scale={1} className="shrink-0" />
						<span className="truncate">{prev.title}</span>
					</Link>
					<Link
						to={prayerUrl({ date, category, id: next.id })}
						replace
						state={TO_TOP}
						className={cn(buttonVariants({ variant: 'default', size: 'lg' }), 'ml-auto h-11 max-w-full min-w-0 gap-2 px-3.5 text-base')}
					>
						<span className="truncate">Next: {next.title}</span>
						<PixelIcon name="right" scale={1} className="shrink-0" />
					</Link>
				</nav>
			</div>
		</main>
	);
}
