import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { books, booksDir } from './books.js';
import { url } from '@family/web-shell/paths';

export type ListenChapter = {
	id: string;
	number: number;
	title: string;
	src: string;
	duration?: number;
	cover?: string;
};

export type ListenBook = {
	id: string;
	kind: 'audiobook' | 'music';
	title: string;
	subtitle: string;
	cover?: string;
	/** Optional small WebP thumbnail for the Listen grid cards (keeps TV stick memory low). */
	thumb?: string;
	totalDuration?: number;
	chapters: ListenChapter[];
	/** Book-specific illustrations (for read-aloud picture books or illustrated chapter books). */
	artSlides?: { src: string; caption: string }[];
};

export type GallerySlide = {
	src: string;
	title: string;
	artist: string;
};

export type FilmItem = {
	slug: string;
	title: string;
	src: string;
	poster?: string;
};

type ManifestChapter = {
	id: string;
	title: string;
	file: string;
	duration?: number;
	cover?: string;
};

type ManifestAudioItem = {
	id: string;
	title: string;
	subtitle: string;
	file?: string;
	duration?: number;
	cover?: string;
	chapters?: ManifestChapter[];
};

type ListenManifest = {
	audiobooks?: ManifestAudioItem[];
	music?: { id: string; title: string; subtitle: string; file: string; duration?: number; cover?: string }[];
	gallery?: { file: string; title: string; artist: string }[];
};

export function loadListenCatalog(): {
	audiobooks: ListenBook[];
	/** Each picture book's reading, for links straight to one (/listen?play=book-<slug>); not shown as cards. */
	bookAudio: ListenBook[];
	music: ListenBook[];
	classicalGallery: GallerySlide[];
	storybookGallery: GallerySlide[];
	films: FilmItem[];
} {
	const dir = booksDir();
	const listenRoot = join(dir, '_listen');
	const manifestPath = join(listenRoot, 'catalog.json');
	const manifest: ListenManifest = existsSync(manifestPath)
		? (JSON.parse(readFileSync(manifestPath, 'utf8')) as ListenManifest)
		: {};

	const allBooks = books();

	const listenThumb = (rel?: string): string | undefined => {
		if (!rel) return undefined;
		const idx = rel.lastIndexOf('/');
		const dirPart = idx >= 0 ? rel.slice(0, idx) : '';
		const base = idx >= 0 ? rel.slice(idx + 1) : rel;
		const thumbRel = (dirPart ? `${dirPart}/thumbs/` : 'thumbs/') + base.replace(/\.[^.]+$/, '.webp');
		return existsSync(join(listenRoot, thumbRel)) ? url(`/media/_listen/${thumbRel}`) : url(`/media/_listen/${rel}`);
	};

	// 1. Multi-chapter & standalone audiobooks from catalog.json
	const extraAudio: ListenBook[] = [];
	for (const a of manifest.audiobooks ?? []) {
		if (a.chapters?.length) {
			const chapters: ListenChapter[] = a.chapters
				.filter((c) => existsSync(join(listenRoot, c.file)))
				.map((c, idx) => ({
					id: c.id,
					number: idx + 1,
					title: c.title,
					src: url(`/media/_listen/${c.file}`),
					duration: c.duration,
					cover: c.cover ? url(`/media/_listen/${c.cover}`) : undefined
				}));
			if (!chapters.length) continue;
			const totalDuration = chapters.reduce((sum, c) => sum + (c.duration ?? 0), 0) || a.duration;
			const artSlides = chapters
				.filter((c) => Boolean(c.cover))
				.map((c) => ({ src: c.cover!, caption: `${a.title} — ${c.title}` }));
			const rawCover = a.cover ?? a.chapters.find((c) => c.cover)?.cover;
			extraAudio.push({
				id: a.id,
				kind: 'audiobook',
				title: a.title,
				subtitle: a.subtitle,
				cover: a.cover ? url(`/media/_listen/${a.cover}`) : chapters[0].cover,
				thumb: listenThumb(rawCover) ?? chapters[0].cover,
				totalDuration,
				chapters,
				artSlides: artSlides.length ? artSlides : undefined
			});
		} else if (a.file && existsSync(join(listenRoot, a.file))) {
			const cover = a.cover ? url(`/media/_listen/${a.cover}`) : undefined;
			extraAudio.push({
				id: a.id,
				kind: 'audiobook',
				title: a.title,
				subtitle: a.subtitle,
				cover,
				thumb: listenThumb(a.cover),
				totalDuration: a.duration,
				chapters: [
					{
						id: a.id,
						number: 1,
						title: a.title,
						src: url(`/media/_listen/${a.file}`),
						duration: a.duration,
						cover
					}
				],
				artSlides: cover ? [{ src: cover, caption: a.title }] : undefined
			});
		}
	}

	// 2. Every read-aloud picture book's reading, as one continuous track. Not shown in the Audiobooks grid (the
	// shelf has them); kept so a link can still play one straight away (/listen?play=book-<slug>).
	const bookAudio: ListenBook[] = allBooks
		.filter((b) => Boolean(b.audio))
		.map((b) => ({
			id: `book-${b.slug}`,
			kind: 'audiobook',
			title: b.title,
			subtitle: `${b.author} · Read-aloud`,
			cover: url(`/media/${b.slug}/${b.cover}`),
			thumb: url(`/media/${b.slug}/${b.coverThumb ?? b.cover}`),
			totalDuration: b.duration,
			chapters: [
				{
					id: `book-${b.slug}`,
					number: 1,
					title: b.title,
					src: url(`/media/${b.slug}/${b.audio}`),
					duration: b.duration,
					cover: url(`/media/${b.slug}/${b.cover}`)
				}
			],
			artSlides: b.pages
				.filter((p) => !p.title)
				.map((p) => ({
					src: url(`/media/${b.slug}/${p.img}`),
					caption: `${b.title} — ${b.author}`
				}))
		}));

	// 3. Calm music & classical lullabies
	const music: ListenBook[] = (manifest.music ?? [])
		.filter((m) => existsSync(join(listenRoot, m.file)))
		.map((m) => {
			const cover = m.cover ? url(`/media/_listen/${m.cover}`) : undefined;
			return {
				id: m.id,
				kind: 'music',
				title: m.title,
				subtitle: m.subtitle,
				cover,
				thumb: listenThumb(m.cover),
				totalDuration: m.duration,
				chapters: [
					{
						id: m.id,
						number: 1,
						title: m.title,
						src: url(`/media/_listen/${m.file}`),
						duration: m.duration,
						cover
					}
				]
			};
		});

	// Include standalone book scores when a book bundles background music
	for (const b of allBooks) {
		if (b.music && existsSync(join(dir, b.slug, b.music.audio))) {
			const cover = url(`/media/${b.slug}/${b.cover}`);
			music.push({
				id: `music-${b.slug}`,
				kind: 'music',
				title: b.music.label,
				subtitle: `From ${b.title}`,
				cover,
				thumb: url(`/media/${b.slug}/${b.coverThumb ?? b.cover}`),
				totalDuration: b.music.duration,
				chapters: [
					{
						id: `music-${b.slug}`,
						number: 1,
						title: b.music.label,
						src: url(`/media/${b.slug}/${b.music.audio}`),
						duration: b.music.duration,
						cover
					}
				]
			});
		}
	}

	// 4. Classical fine art gallery slides
	const classicalGallery: GallerySlide[] = (manifest.gallery ?? [])
		.filter((g) => existsSync(join(listenRoot, g.file)))
		.map((g) => ({
			src: url(`/media/_listen/${g.file}`),
			title: g.title,
			artist: g.artist
		}));

	// 5. Storybook watercolor gallery slides
	const storybookGallery: GallerySlide[] = [];
	for (const b of allBooks) {
		const pics = b.pages.filter((p) => !p.title).slice(0, 6);
		for (const p of pics) {
			storybookGallery.push({
				src: url(`/media/${b.slug}/${p.img}`),
				title: b.title,
				artist: b.author
			});
		}
	}

	// 6. Optional standalone films dropped into _films/
	const films: FilmItem[] = [];
	const filmsDir = join(dir, '_films');
	if (existsSync(filmsDir)) {
		const videoExts = new Set(['.mp4', '.m4v', '.webm']);
		for (const f of readdirSync(filmsDir).sort()) {
			const ext = extname(f).toLowerCase();
			if (!videoExts.has(ext)) continue;
			const base = f.slice(0, -ext.length);
			const title = base.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
			const poster = ['.jpg', '.jpeg', '.png', '.webp']
				.map((pe) => `${base}${pe}`)
				.find((pf) => existsSync(join(filmsDir, pf)));
			films.push({
				slug: base,
				title,
				src: url(`/media/_films/${f}`),
				poster: poster ? url(`/media/_films/${poster}`) : undefined
			});
		}
	}

	return {
		audiobooks: extraAudio,
		bookAudio,
		music,
		classicalGallery,
		storybookGallery,
		films
	};
}
