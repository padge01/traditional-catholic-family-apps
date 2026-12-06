/**
 * Checks a Storybook media folder and writes what the apps read: catalog.json and books/<slug>.json.
 *
 *   node src/build.ts --media ~/.cache/family-tv-media/storybook --out ../web/public/content
 *
 * The home folder and the public folder are built the same way; the public one has fewer books. Nothing is
 * written unless every book and the Listen catalogue pass, and every problem found is printed.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import * as v from 'valibot';
import { checkBook, checkListen, type Find } from './check.ts';
import { Book, Catalog, SourceBook, SourceListen, type BookSummary } from './schema.ts';
import { arrange, ShelfRules, shelfOf } from './shelves.ts';

const { values } = parseArgs({ options: { media: { type: 'string' }, out: { type: 'string' } } });
const tilde = (p: string) => (p.startsWith('~/') ? join(homedir(), p.slice(2)) : p);
if (!values.media || !values.out) {
	console.error('usage: node src/build.ts --media <media folder> --out <output folder>');
	process.exit(2);
}
const media = realpathSync(resolve(tilde(values.media)));
const out = resolve(tilde(values.out));

/** The same recording or picture may be kept in another encoding (the TV's smaller builds use .m4a and .webp). */
const SAME_KIND = [
	['.mp3', '.m4a', '.ogg', '.opus'],
	['.jpg', '.jpeg', '.webp', '.png', '.avif']
];

const find: Find = (path) => {
	const inside = (p: string) => {
		try {
			const real = realpathSync(join(media, p));
			return real.startsWith(media + sep) && statSync(real).isFile();
		} catch {
			return false;
		}
	};
	if (inside(path)) return path;
	const ext = extname(path).toLowerCase();
	const stem = path.slice(0, path.length - ext.length);
	const other = SAME_KIND.find((kind) => kind.includes(ext))?.find((e) => inside(stem + e));
	return other ? stem + other : undefined;
};

const issues = (result: v.SafeParseResult<v.GenericSchema>) =>
	(result.issues ?? []).map((i) => `${v.getDotPath(i) ?? '(top)'}: ${i.message}`);

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

const problems: string[] = [];
const rulesParsed = v.safeParse(ShelfRules, readJson(new URL('../shelves.json', import.meta.url).pathname));
if (!rulesParsed.success) {
	console.error(`shelves.json:\n  ${issues(rulesParsed).join('\n  ')}`);
	process.exit(1);
}
const rules = rulesParsed.output;

const books: Book[] = [];
for (const folder of readdirSync(media).sort()) {
	if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(folder) || !existsSync(join(media, folder, 'book.json'))) continue;
	let json: unknown;
	try {
		json = readJson(join(media, folder, 'book.json'));
	} catch (e) {
		problems.push(`${folder}: book.json is not readable JSON (${(e as Error).message})`);
		continue;
	}
	const parsed = v.safeParse(SourceBook, json);
	if (!parsed.success) {
		for (const p of issues(parsed)) problems.push(`${folder}: ${p}`);
		continue;
	}
	const { book, problems: found } = checkBook(parsed.output, folder, shelfOf(parsed.output, rules), find);
	for (const p of found) problems.push(`${folder}: ${p}`);
	books.push(book);
}
if (books.length === 0) problems.push(`no books in ${media}`);

let listen: SourceListen = { audiobooks: [], music: [], gallery: [] };
const listenFile = join(media, '_listen', 'catalog.json');
if (existsSync(listenFile)) {
	const parsed = v.safeParse(SourceListen, readJson(listenFile));
	if (!parsed.success) for (const p of issues(parsed)) problems.push(`_listen/catalog.json: ${p}`);
	else {
		const checked = checkListen(parsed.output, find);
		for (const p of checked.problems) problems.push(`_listen: ${p}`);
		listen = checked.listen;
	}
}

const audiobookIds = new Set(listen.audiobooks.map((a) => a.id));
const bookSlugs = new Set(books.map((b) => b.slug));

const linkedBooks: Book[] = books.map((b) => (audiobookIds.has(b.slug) ? { ...b, audiobookId: b.slug } : b));

const linkedListen: Catalog['listen'] = {
	...listen,
	audiobooks: listen.audiobooks.map((a) => (bookSlugs.has(a.id) ? { ...a, bookSlug: a.id } : a))
};

const summaries: BookSummary[] = linkedBooks.map((b) => ({
	slug: b.slug,
	title: b.title,
	author: b.author,
	blurb: b.blurb,
	cover: b.cover,
	...(b.coverThumb ? { coverThumb: b.coverThumb } : {}),
	coverW: b.coverW,
	coverH: b.coverH,
	shelf: b.shelf,
	pages: b.pages.length,
	duration: b.readings[0].duration,
	readers: b.readings.length,
	music: Boolean(b.music),
	film: Boolean(b.film),
	...(b.audiobookId ? { audiobookId: b.audiobookId } : {})
}));
const standaloneAudiobooksByShelf = new Map<string, string[]>();
for (const a of linkedListen.audiobooks) {
	if (a.bookSlug) continue; // paired titles live once under books[]
	const shelfId = shelfOf({ slug: a.id, author: a.subtitle }, rules);
	const list = standaloneAudiobooksByShelf.get(shelfId) ?? [];
	list.push(a.id);
	standaloneAudiobooksByShelf.set(shelfId, list);
}

const shelves = arrange(linkedBooks, rules).map((s) => {
	const audiobooks = standaloneAudiobooksByShelf.get(s.id);
	return audiobooks?.length ? { ...s, audiobooks: audiobooks.sort((a, b) => a.localeCompare(b)) } : s;
});

const catalog: Catalog = { shelves, books: summaries, listen: linkedListen };

// What is written must be what the apps expect.
const written = v.safeParse(Catalog, catalog);
if (!written.success) for (const p of issues(written)) problems.push(`catalog.json (as built): ${p}`);
for (const b of linkedBooks) {
	const ok = v.safeParse(Book, b);
	if (!ok.success) for (const p of issues(ok)) problems.push(`books/${b.slug}.json (as built): ${p}`);
}

if (problems.length > 0) {
	console.error(`${problems.length} problem${problems.length === 1 ? '' : 's'} in ${media}; nothing written:\n  ${problems.join('\n  ')}`);
	process.exit(1);
}

rmSync(join(out, 'books'), { recursive: true, force: true });
mkdirSync(join(out, 'books'), { recursive: true });
writeFileSync(join(out, 'catalog.json'), JSON.stringify(catalog));
for (const b of linkedBooks) writeFileSync(join(out, 'books', `${b.slug}.json`), JSON.stringify(b));

const chapters = listen.audiobooks.reduce((n, a) => n + a.chapters.length, 0);
console.log(
	`${books.length} books on ${catalog.shelves.length} shelves (${catalog.shelves.map((s) => `${s.label} ${s.books.length}`).join(', ')}); ` +
		`${listen.audiobooks.length} audiobooks (${chapters} chapters), ${listen.music.length} music, ${listen.gallery.length} paintings → ${out}`
);
