import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import sharp from 'sharp';
import { COLORS, RANKS, SEASONS, feastName, plain, seasonLabel } from '../../content/src/liturgy.ts';
import { sundayOf } from '../../content/src/stories.ts';
import { checkChant } from '../../content/src/check-chant.mjs';
import { checkBooks } from '../../content/src/check-books.mjs';
import { inventory, validateOrigin, verifyExport, verifyFiles } from '../../tv/scripts/delivery.mjs';
import { library } from './books.mjs';

export function contentUrl(value) {
	if (!value) return '';
	validateOrigin(value);
	return value;
}

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const write = (path, data) => writeFileSync(path, JSON.stringify(data));
const dates = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' });

export function stageDay(day) {
	return {
		...day, longDate: dates.format(new Date(day.date)), name: feastName(day), seasonName: seasonLabel(day),
		sunday: sundayOf(day.feast), comms: day.commemorations.map(plain).filter((name) => !/^feria/i.test(name)).join(' · ')
	};
}

export async function stage(root) {
	const { LITURGICAL_SWATCH } = await import('../../tv/src/theme.ts');
	const base = contentUrl(process.env.OREMUS_CONTENT_URL);
	const version = base.split('/').at(-1);
	const pub = resolve(base ? join(root, '../tv/dist/content', version) : join(root, '../web/public'));
	const media = base ? join(pub, 'media') : join(root, '../content/media');
	if (base) {
		verifyExport(pub, version);
		checkBooks(pub);
		checkChant(pub);
	}
	const tracks = base ? read(join(pub, 'chant.json')).tracks : [];
	const tv = join(root, '../tv/assets');
	const dir = join(root, 'out/channel');
	rmSync(dir, { recursive: true, force: true });
	mkdirSync(join(dir, 'assets'), { recursive: true });
	mkdirSync(join(dir, 'content/calendar'), { recursive: true });
	for (const path of ['source', 'components', 'manifest']) cpSync(join(root, path), join(dir, path), { recursive: true });
	for (const file of ['Jacquard24.ttf', 'AlagardLectern.ttf', 'O.png']) cpSync(join(tv, file), join(dir, 'assets', file));
	for (const file of ['Jacquard24.txt', 'Oremus.txt', 'Divinum-Officium.txt']) cpSync(join(root, '../web/public/licenses', file), join(dir, file));
	if (base) cpSync(join(pub, 'recordings.md'), join(dir, 'recordings.md'));
	const banner = sharp(join(tv, 'tv-banner.png'));
	await banner.clone().resize(290, 218, { fit: 'contain', background: '#efe4c8' }).png().toFile(join(dir, 'assets/icon.png'));
	await banner.resize(1280, 720).png({ palette: true }).toFile(join(dir, 'assets/splash.png'));
	const calendar = join(pub, 'content/calendar');
	const years = readdirSync(calendar).filter((file) => /^\d{4}\.json$/.test(file)).sort();
	const allDates = [];
	const books = library(pub, dir, !!base);
	const months = [];
	const monthTitle = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
	for (const file of years) {
		const { days } = read(join(calendar, file));
		const index = {};
		for (const day of days) {
			if (day.date.endsWith('-01')) {
				const first = new Date(day.date);
				months.push({ title: monthTitle.format(first), start: allDates.length, weekday: first.getUTCDay(), count: 0 });
			}
			months.at(-1).count++;
			index[day.date] = { ...stageDay(day), ...books.prepare(day), monthIndex: months.length - 1 };
			allDates.push(day.date);
		}
		write(join(dir, 'content/calendar', file), index);
	}
	if (!allDates.length) throw new Error('No calendar days');
	const swatches = Object.fromEntries(Object.entries(LITURGICAL_SWATCH).map(([key, { bg }]) => [key, `0x${bg.slice(1)}FF`]));
	const themes = readFileSync(join(root, '../tv/global.css'), 'utf8').split('.dark:root').map((sheet) =>
		Object.fromEntries([...sheet.matchAll(/--([\w-]+): #(\w{6});/g)].map(([, key, hex]) => [key, `0x${hex}FF`]))
	);
	const sizes = {};
	const bookArt = new Set(books.art);
	for (const file of ['pictures.json', 'stories.json']) cpSync(join(pub, 'content', file), join(dir, 'content', file));
	for (const { file } of Object.values(read(join(dir, 'content/pictures.json')))) books.art.add(file);
	for (const file of books.art) {
		if (!/^((day|rosary|prayers|jesse-tree)\/)?[\w-]+\.jpg$/.test(file)) throw new Error(`Unexpected picture: ${file}`);
		const target = join(dir, 'media', file);
		mkdirSync(dirname(target), { recursive: true });
		const { width, height } = await sharp(join(media, file)).resize(260, 260, { fit: 'inside' }).jpeg({ quality: 60, mozjpeg: true }).toFile(target);
		if (bookArt.has(file)) sizes[file] = { file, w: width, h: height };
	}
	const { meditations, ...sections } = books.finish();
	const layout = { tracks, months, sizes, ...sections, dates: allDates, themes, swatches, colors: COLORS, ranks: RANKS, seasons: SEASONS };
	// The edition's recordings, pictures and current books are the site's own files: its base without the version.
	write(join(dir, 'config.json'), { base, root: base ? base.slice(0, -17) : '', ...layout, meditations });
	if (base) {
		const snapshot = join(root, '../tv/dist/roku', version);
		const expected = inventory(join(dir, 'content'));
		if (existsSync(snapshot)) {
			verifyFiles(join(snapshot, 'content'), expected);
			if (JSON.stringify(read(join(snapshot, 'layout.json'))) !== JSON.stringify(layout) ||
				JSON.stringify(read(join(snapshot, 'meditations.json'))) !== JSON.stringify(meditations)) throw new Error('Conflicting Roku snapshot');
		} else {
			cpSync(join(dir, 'content'), join(snapshot, 'content'), { recursive: true });
			write(join(snapshot, 'layout.json'), layout);
			write(join(snapshot, 'meditations.json'), meditations);
			write(join(snapshot, 'inventory.json'), inventory(snapshot));
		}
	}
	return dir;
}
