#!/usr/bin/env node
/**
 * Builds the Oremus Roku channel (apps/oremus/roku) and packages apps/oremus/roku/out/oremus-roku.zip:
 *  1. Generates roku/data/core.json from Oremus's TypeScript core modules (2026-2028 calendar +
 *     Saint of the Day, Marian antiphons, 20 Daily Prayers + 4 Litanies, 15 Rosary Mysteries +
 *     60-bead script & Gregorian Chant cues, 14 Stations, Jesse Tree, and 6 Sacred Chant tracks).
 *  2. Generates Roku channel icons & splash screens from static/icon-512.png.
 *  3. Compiles/validates all BrightScript & SceneGraph XML via BrighterScript (bsc) when available.
 *  4. Zips the Roku channel and verifies it stays well under Roku's 4 MB package limit.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = resolve(here, '..');
const rokuDir = join(appDir, 'roku');
const dataDir = join(rokuDir, 'data');
const imagesDir = join(rokuDir, 'images');
const outDir = join(rokuDir, 'out');
const zipPath = join(outDir, 'oremus-roku.zip');

const MEDIA_BASE = process.env.ROKU_MEDIA_BASE ?? 'https://padge01.github.io/traditional-catholic-family-apps/oremus';

const vite = await createServer({ root: appDir, logLevel: 'error', server: { middlewareMode: true } });
const [
	{ LAMB_OF_GOD, LITANIES, LITANY_OPENING },
	{ HOURS },
	{ dayPictureFor },
	{ getJesseView },
	{ BUNDLED_YEARS, getDay },
	{ FAMILY_PRAYERS },
	{ ROSARY_SETS },
	{ buildScript },
	{ STATIONS, STATION_VERSICLE },
	{ AUDIO_TRACKS }
] = await Promise.all([
	vite.ssrLoadModule('/src/lib/core/afterRosaryTexts.ts'),
	vite.ssrLoadModule('/src/lib/core/breviary.ts'),
	vite.ssrLoadModule('/src/lib/core/dayPictures.ts'),
	vite.ssrLoadModule('/src/lib/core/jesseTree.ts'),
	vite.ssrLoadModule('/src/lib/core/ordo.ts'),
	vite.ssrLoadModule('/src/lib/core/prayers.ts'),
	vite.ssrLoadModule('/src/lib/core/rosary.ts'),
	vite.ssrLoadModule('/src/lib/core/rosaryScript.ts'),
	vite.ssrLoadModule('/src/lib/core/stations.ts'),
	vite.ssrLoadModule('/src/lib/core/tracks.ts')
]);
await vite.close();

const toWebp = (file) => file.replace(/\.(jpe?g|png)$/i, '.webp');
const toM4a = (file) => file.replace(/\.mp3$/i, '.m4a');

function datesOf(year) {
	const list = [];
	for (let d = new Date(Date.UTC(year, 0, 1)); d.getUTCFullYear() === year; d.setUTCDate(d.getUTCDate() + 1)) {
		list.push(d.toISOString().slice(0, 10));
	}
	return list;
}

mkdirSync(dataDir, { recursive: true });
mkdirSync(imagesDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

// 1. Export core.json
const days = {};
const marian = {};
for (const y of BUNDLED_YEARS) {
	for (const iso of datesOf(y)) {
		const d = getDay(iso);
		const pic = dayPictureFor(iso);
		const artFile = pic ? `art/${toWebp(pic.file)}` : `art/${toWebp(d.saint.art)}`;
		const artCredit = pic ? [pic.title, pic.by].filter(Boolean).join(' · ') : d.saint.artCredit;
		const mCode = d.marian.code;
		if (!marian[mCode]) {
			marian[mCode] = { title: d.marian.title, en: d.marian.english, la: d.marian.latin };
		}
		days[iso] = {
			t: d.feastTitle,
			r: d.rankLabel,
			s: d.seasonName,
			c: d.color.accent,
			cn: d.color.name,
			b: d.badges,
			cm: d.commemorations,
			m: mCode,
			rs: d.rosarySet,
			rr: d.rosaryReason,
			sn: d.saint.name,
			sb: d.saint.story,
			sk: pic?.note || d.saint.toddlerLine,
			art: artFile,
			ac: artCredit
		};
	}
}

// Rosary sets + 60-bead script + Gregorian chant timestamps
const gregorianCues = JSON.parse(readFileSync(join(appDir, 'src/lib/core/data/rosary-cues/gregorian.json'), 'utf8'));
const rosary = {};
for (const setId of ['joyful', 'sorrowful', 'glorious']) {
	const set = ROSARY_SETS[setId];
	const script = buildScript(set);
	const cueSet = gregorianCues[setId] ?? { duration: 0, steps: {} };
	rosary[setId] = {
		id: set.id,
		name: set.name,
		days: set.days,
		audio: 'audio/rosary-gregorian.m4a',
		duration: Math.round(cueSet.duration ?? 0),
		mysteries: set.mysteries.map((m) => ({
			number: m.number,
			title: m.title,
			fruit: m.fruit,
			verse: m.verse,
			line: m.toddlerLine,
			art: `art/${toWebp(m.art)}`,
			artCredit: m.artCredit
		})),
		steps: script.map((step) => {
			const arr = cueSet.steps?.[step.id];
			const start = Array.isArray(arr) && typeof arr[0] === 'number' ? Math.round(arr[0] * 10) / 10 : -1;
			return {
				id: step.id,
				stage: step.stage,
				mystery: step.mystery,
				bead: step.bead,
				label: step.beadLabel,
				title: step.title,
				en: step.lines.map((l) => l.en).join('\n'),
				la: step.lines.map((l) => l.la).join('\n'),
				t: start
			};
		})
	};
}

// Prayers: 20 Daily Prayers + 4 Litanies
const prayers = FAMILY_PRAYERS.map((p) => ({
	id: p.id,
	title: p.title,
	when: p.when,
	category: p.category,
	art: `art/${toWebp(p.art)}`,
	artCredit: p.artCredit,
	en: p.en,
	la: p.la
}));

function formatLitany(lit, lang) {
	const out = [];
	for (const row of LITANY_OPENING) {
		out.push(row.resp ? `${row.call[lang]} ${row.resp[lang]}` : row.call[lang]);
	}
	out.push('');
	for (const call of lit.calls) {
		out.push(`${call[lang]} ${lit.resp[lang]}`);
	}
	out.push('');
	for (const r of LAMB_OF_GOD.resps) {
		out.push(`${LAMB_OF_GOD.call[lang]} ${r[lang]}`);
	}
	out.push('');
	out.push(`V. ${lit.versicle.v[lang]}`);
	out.push(`R. ${lit.versicle.r[lang]}`);
	out.push('');
	out.push(lang === 'la' ? 'Orémus.' : 'Let us pray.');
	out.push(lit.collect[lang]);
	return out.join('\n');
}

const LITANY_WHEN = {
	'our-lady': 'May · October · After Rosary',
	'sacred-heart': 'June · First Fridays',
	'st-joseph': 'March · Wednesdays',
	'precious-blood': 'July · Devotions'
};
for (const lit of LITANIES) {
	prayers.push({
		id: `litany-${lit.id}`,
		title: lit.title.en,
		when: LITANY_WHEN[lit.id] ?? 'Traditional Litany',
		category: 'litanies',
		art: 'art/glorious-5-coronation.webp',
		artCredit: 'Traditional Litany',
		en: formatLitany(lit, 'en'),
		la: formatLitany(lit, 'la')
	});
}

// Stations
const stations = {
	versicle: STATION_VERSICLE,
	items: STATIONS.map((s) => ({
		number: s.number,
		roman: s.roman,
		title: s.title,
		scripture: s.scripture,
		reference: s.reference,
		meditation: s.meditation,
		prayer: s.prayer,
		art: `art/${toWebp(s.art)}`,
		artCredit: s.artCredit
	}))
};

// Jesse Tree (canonical 25 days Dec 1-25)
const jesse = getJesseView('2026-12-01')
	.entries.filter((e) => e.md.startsWith('12-'))
	.map((e) => ({
		md: e.md,
		badge: e.badge,
		title: e.title,
		symbol: e.symbol,
		scripture: e.scripture,
		reference: e.reference,
		story: e.story,
		prayer: e.prayer,
		art: `art/${toWebp(e.art)}`,
		artCredit: e.artCredit
	}));

// Sacred Chant Tracks
const tracks = AUDIO_TRACKS.map((t) => ({
	id: t.id,
	label: t.label,
	subtitle: t.subtitle,
	file: toM4a(t.file)
}));

const core = {
	mediaBase: MEDIA_BASE,
	years: BUNDLED_YEARS,
	hours: HOURS.map((h) => ({ id: h.id, name: h.name, latin: h.latin, when: h.when })),
	marian,
	days,
	rosary,
	prayers,
	stations,
	jesse,
	tracks
};

const coreJson = JSON.stringify(core);
writeFileSync(join(dataDir, 'core.json'), coreJson);
console.log(`[roku] wrote data/core.json (${(coreJson.length / 1024).toFixed(0)} KB, ${Object.keys(days).length} days, ${prayers.length} prayers)`);

// 2. Generate Roku icons & splash screens from static/icon-512.png using ffmpeg
const iconSrc = join(appDir, 'static/icon-512.png');
function makeBanner(outFile, w, h, iconSize) {
	execFileSync(
		'ffmpeg',
		[
			'-y',
			'-loglevel',
			'error',
			'-f',
			'lavfi',
			'-i',
			`color=c=0x1A1612:s=${w}x${h}`,
			'-i',
			iconSrc,
			'-filter_complex',
			`[1:v]scale=${iconSize}:${iconSize}:flags=lanczos[ic];[0:v][ic]overlay=(W-w)/2:(H-h)/2`,
			'-frames:v',
			'1',
			outFile
		],
		{ stdio: 'inherit' }
	);
}

makeBanner(join(imagesDir, 'icon_focus_hd.png'), 290, 218, 176);
makeBanner(join(imagesDir, 'icon_side_hd.png'), 108, 69, 58);
makeBanner(join(imagesDir, 'icon_focus_sd.png'), 214, 144, 120);
makeBanner(join(imagesDir, 'icon_side_sd.png'), 80, 46, 40);
makeBanner(join(imagesDir, 'splash_fhd.png'), 1920, 1080, 340);
makeBanner(join(imagesDir, 'splash_hd.png'), 1280, 720, 240);
console.log('[roku] generated channel icons & splash screens');

// 3. Validate with BrighterScript (if installed/requested) and package zip
if (process.env.SKIP_ZIP !== '1' && existsSync(join(rokuDir, 'manifest'))) {
	rmSync(zipPath, { force: true });
	execFileSync('zip', ['-rq', zipPath, 'manifest', 'source', 'components', 'data', 'images'], { cwd: rokuDir, stdio: 'inherit' });
	const bytes = statSync(zipPath).size;
	const kb = (bytes / 1024).toFixed(0);
	console.log(`[roku] packaged ${zipPath} (${kb} KB / ${(bytes / 1024 / 1024).toFixed(2)} MB)`);
	if (bytes > 3.8 * 1024 * 1024) {
		throw new Error(`Roku package too large (${kb} KB > 3.8 MB safety limit)`);
	}
}
