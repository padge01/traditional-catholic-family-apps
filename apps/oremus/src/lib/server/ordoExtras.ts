/**
 * Ordo extras: the day's Collect (the Opening Prayer of Mass, English and Latin) and a medieval
 * illumination for the day, from the public SSPX Ordo API (https://ordo.fsspx.org/api/v1).
 *
 * Home-server only: the offline APK, the desktop app and the Pages site never ask for them, and Today
 * simply keeps its bundled painting. Everything fetched is kept on disk (ORDO_CACHE_DIR, else
 * DATA/ordo-cache, else MEDIA/ordo-cache), so each day is asked of the API once; a failed fetch is
 * retried after a few minutes, never cached.
 *
 * Only plain text leaves this module: the API's HTML is reduced to words, and pictures come through
 * /api/ordo-art/[date], never straight from the API.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { OrdoArt, OrdoExtras, OrdoLang } from '../core/extras.js';
import { MEDIA_ROOT } from './media.js';

export type { OrdoArt, OrdoExtras };

const API = 'https://ordo.fsspx.org/api/v1';
const IMAGE_HOST = 'https://ordo.fsspx.org/images/';
const SOURCE = 'civitates-foederatae';
const TIMEOUT_MS = 8000;
const RETRY_AFTER_MS = 10 * 60_000;
const MAX_ART_BYTES = 4 * 1024 * 1024;

interface Cached {
	extras: OrdoExtras;
	/** Where the illumination is fetched from (ordo.fsspx.org/images only). */
	imageUrls?: string[];
}

export function ordoExtrasEnabled(): boolean {
	return import.meta.env.VITE_OFFLINE !== '1';
}

export function ordoCacheRoot(): string {
	const env = process.env.ORDO_CACHE_DIR ?? (process.env.DATA ? join(process.env.DATA, 'ordo-cache') : undefined);
	return resolve(env ?? join(MEDIA_ROOT, 'ordo-cache'));
}

// ---------------------------------------------------------------------------------------------------
// Text

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', '#39': '’', nbsp: ' ' };

function decode(s: string): string {
	return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (all, e: string) => {
		if (e[0] === '#') {
			const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
			return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
		}
		return ENTITIES[e.toLowerCase()] ?? all;
	});
}

/** HTML to plain words: no tags, no entities, single spaces. */
export function plainText(html: string): string {
	return decode(html.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]*>/g, ' '))
		.replace(/[<>]/g, '')
		.replace(/\s+/g, ' ')
		.replace(/\s+([,.;:!?])/g, '$1')
		.trim();
}

/** The day's Collect: the first oratio of the Mass, without the commemorations that follow it. */
export function extractCollect(html: unknown): string | undefined {
	if (typeof html !== 'string') return undefined;
	const m = /<p\b[^>]*class\s*=\s*["'][^"']*\boratio\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i.exec(html);
	const text = m ? plainText(m[1]) : '';
	// A collect is a few lines; anything far longer is not what this card is for.
	return text && text.length <= 1200 ? text : undefined;
}

// ---------------------------------------------------------------------------------------------------
// Pictures

/** Scenes a 4-year-old should not meet unprepared: the Last Judgment, martyrdoms, the dead, nudity. */
const NOT_FOR_LITTLE_ONES =
	/judg(e)?ment|\bhell|demon|devil|satan|damned|\bdeath|\bdead\b|dying|martyrdom|behead|decapitat|massacre|slaughter|innocents|crucif|flagell|scourg|tortur|torment|execut|skull|corpse|murder|\bkill|slain|blood|wound|burial|entomb|lamentation|piet[àa]|apocalyp|beast|plague|bathsheba|bathing|\bnude|naked|drunk|\bsores?\b|leviathan|vices|massacr/i;

interface ApiImage {
	kind?: string;
	title?: string;
	caption?: string;
	credit?: string;
	artist?: string;
	institution?: string;
	url?: string;
	width?: number;
	height?: number;
}

export function kidSafe(img: ApiImage): boolean {
	return !NOT_FOR_LITTLE_ONES.test(`${img.title ?? ''} ${img.caption ?? ''}`);
}

/** The first sentence of a caption, kept short. */
export function shortCaption(caption?: string): string {
	const text = plainText(caption ?? '');
	const first = /^(.{20,}?[.!?])(\s|$)/.exec(text)?.[1] ?? text;
	if (first.length <= 200) return first;
	const cut = first.slice(0, 200);
	return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}…`;
}

/** The illumination Oremus shows for a day: the API's first kid-safe picture, always the same one. */
export function pickIllumination(images: unknown): { image: ApiImage; urls: string[] } | null {
	if (!Array.isArray(images)) return null;
	for (const img of images as ApiImage[]) {
		if (!img || typeof img.url !== 'string' || !img.url.startsWith(IMAGE_HOST)) continue;
		if (!img.title || !kidSafe(img)) continue;
		const at = (w: number) => img.url!.replace('{width}', String(w)).replace('{format}', 'webp');
		const urls = [at(800), at(640)];
		if (!urls.every((u) => u.startsWith(IMAGE_HOST) && !/[{}\s]/.test(u))) continue;
		return { image: img, urls };
	}
	return null;
}

// ---------------------------------------------------------------------------------------------------
// Fetching and the disk cache

const HEADERS = { accept: 'application/json', 'user-agent': 'Oremus/1.0 (family prayer app)' };

export async function getJson(path: string): Promise<Record<string, unknown>> {
	const res = await fetch(`${API}${path}`, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS) });
	if (!res.ok) throw new Error(`Ordo API ${res.status} for ${path}`);
	return (await res.json()) as Record<string, unknown>;
}

function collectOf(texts: Record<string, unknown>): string | undefined {
	const missa = (texts.texts as { missa?: { items?: Record<string, unknown> } } | undefined)?.missa;
	return extractCollect(missa?.items?.oratio);
}

export function writeAtomic(file: string, data: string | Uint8Array) {
	mkdirSync(dirname(file), { recursive: true });
	const temp = `${file}.${process.pid}.tmp`;
	writeFileSync(temp, data);
	renameSync(temp, file);
}

const memory = new Map<string, Cached>();
const failedAt = new Map<string, number>();
const pending = new Map<string, Promise<Cached | null>>();

async function fetchDay(date: string): Promise<Cached> {
	const [y, m, d] = date.split('-').map(Number);
	const day = `/calendar/${y}/${m}/${d}`;
	const [en, la, imgs] = await Promise.all([
		getJson(`${day}/texts?lang=en&source=${SOURCE}`),
		getJson(`${day}/texts?lang=la&source=${SOURCE}`),
		getJson(`${day}/images?lang=en&source=${SOURCE}`)
	]);
	const extras: OrdoExtras = { date };
	const collect = { en: collectOf(en), la: collectOf(la) };
	if (collect.en || collect.la) extras.collect = collect;
	const picked = pickIllumination(imgs.images);
	if (picked) {
		const { image } = picked;
		extras.art = {
			title: plainText(image.title ?? ''),
			caption: shortCaption(image.caption),
			credit: [image.artist, image.institution ?? image.credit].map((s) => plainText(s ?? '')).filter(Boolean).join(' · '),
			src: `/api/ordo-art/${date}`,
			width: Number(image.width) || 0,
			height: Number(image.height) || 0
		};
	}
	return { extras, imageUrls: picked?.urls };
}

/** The day's extras: from memory, disk, or (once) the API. Null when the API cannot be reached. */
async function cachedDay(date: string): Promise<Cached | null> {
	const hit = memory.get(date);
	if (hit) return hit;
	const file = join(ordoCacheRoot(), `${date}.json`);
	try {
		const disk = JSON.parse(readFileSync(file, 'utf8')) as Cached;
		memory.set(date, disk);
		return disk;
	} catch {
		// not cached yet
	}
	if (Date.now() - (failedAt.get(date) ?? 0) < RETRY_AFTER_MS) return null;
	let run = pending.get(date);
	if (!run) {
		run = fetchDay(date)
			.then((day) => {
				memory.set(date, day);
				try {
					writeAtomic(file, JSON.stringify(day));
				} catch (e) {
					console.warn('[ordo-extras] could not cache', date, (e as Error).message);
				}
				return day;
			})
			.catch((e) => {
				failedAt.set(date, Date.now());
				console.warn('[ordo-extras] unavailable for', date, (e as Error).message);
				return null;
			})
			.finally(() => pending.delete(date));
		pending.set(date, run);
	}
	return run;
}

/** Today's Collect and illumination for the page, or {} when there are none (or no network). */
export async function ordoExtras(date: string, lang?: OrdoLang | null): Promise<OrdoExtras> {
	if (!ordoExtrasEnabled()) return {};
	const cached = await cachedDay(date);
	if (!cached) return {};
	if (lang && lang !== 'en' && lang !== 'la' && !cached.extras.collect?.[lang]) {
		try {
			const [y, m, d] = date.split('-').map(Number);
			const res = await getJson(`/calendar/${y}/${m}/${d}/texts?lang=${lang}&source=${SOURCE}`);
			const text = collectOf(res);
			if (text) {
				cached.extras.collect = { ...(cached.extras.collect ?? {}), [lang]: text };
				memory.set(date, cached);
				try {
					writeAtomic(join(ordoCacheRoot(), `${date}.json`), JSON.stringify(cached));
				} catch {}
			}
		} catch (e) {
			console.warn('[ordo-extras] lang fetch failed', date, lang, (e as Error).message);
		}
	}
	return cached.extras;
}

const artPending = new Map<string, Promise<string | null>>();
const artFailedAt = new Map<string, number>();

/** The day's illumination as a file on disk (WebP, 800px wide), or null when there is none. */
export async function ordoArtFile(date: string): Promise<string | null> {
	if (!ordoExtrasEnabled()) return null;
	const file = join(ordoCacheRoot(), 'art', `${date}.webp`);
	if (existsSync(file) && statSync(file).size > 0) return file;
	if (Date.now() - (artFailedAt.get(date) ?? 0) < RETRY_AFTER_MS) return null;
	const day = await cachedDay(date);
	if (!day?.extras.art || !day.imageUrls?.length) return null;
	let run = artPending.get(date);
	if (!run) {
		run = (async () => {
			for (const u of day.imageUrls!) {
				if (!u.startsWith(IMAGE_HOST)) continue;
				try {
					const res = await fetch(u, { headers: { accept: 'image/webp', 'user-agent': HEADERS['user-agent'] }, signal: AbortSignal.timeout(TIMEOUT_MS * 2) });
					if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('image/webp')) continue;
					const bytes = new Uint8Array(await res.arrayBuffer());
					// A WebP file starts RIFF....WEBP.
					const riff = String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP';
					if (!riff || bytes.length > MAX_ART_BYTES) continue;
					writeAtomic(file, bytes);
					return file;
				} catch (e) {
					console.warn('[ordo-art] fetch failed for', date, (e as Error).message);
				}
			}
			artFailedAt.set(date, Date.now());
			return null;
		})().finally(() => artPending.delete(date));
		artPending.set(date, run);
	}
	return run;
}
