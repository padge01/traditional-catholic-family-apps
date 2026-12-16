/**
 * The TV and Roku editions on the Oremus site, the folder GitHub Pages serves at …/oremus/ (see UPDATES.md).
 *
 * The website's own files are the current edition's: one copy of each recording, picture and book for the website, the
 * TV and Roku. Beside them the site holds:
 * - `<version>/manifest.json` for the current edition and every recorded one (published/editions);
 * - `<version>/content/…`, a recorded edition's books that now differ from the site's. Roku reads the site's copy first
 *   and uses whichever copy matches the SHA-256 in its edition's inventory;
 * - `updates/v1/<baseline>/`, the committed pointers and the patches they name, made again here and checked.
 *
 * Pictures may be replaced in place: every edition then shows the site's copy over its packaged preview. Recordings
 * never change in place while an edition streams them.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { validateOrigin, verifyExport } from './delivery.mjs';
import { makePatch, snapshot } from './prepare-update.mjs';
import { bytesFromCommit, isBook, isHosted, isRecording, manifestText, PUBLISHED, readEditions, readPointers, REPOSITORY } from './published.mjs';

export const SITE = 'https://padge01.github.io/traditional-catholic-family-apps/oremus';
const dist = resolve(import.meta.dirname, '../dist');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const recorded = record => ({ release: { version: record.version, files: record.native }, nativeFiles: record.native, rokuFiles: record.roku });

/**
 * Adds the TV and Roku editions to a built website folder; returns what it kept. `current` is the edition this commit
 * builds (`snapshot(dist, version)`: its export and its Roku snapshot).
 */
export function assembleEditions(site, current, { published = PUBLISHED, repository = REPOSITORY } = {}) {
	const { version } = current.release;
	const editions = readEditions(published);
	const pointers = readPointers(published);
	const digests = new Map();
	const digest = path => {
		if (!digests.has(path)) digests.set(path, existsSync(join(site, path)) ? sha256(readFileSync(join(site, path))) : null);
		return digests.get(path);
	};
	for (const [path, file] of Object.entries(current.nativeFiles)) {
		if (isHosted(path) && digest(path) !== file.sha256) throw new Error(`The website is not edition ${version}: ${path}`);
	}
	const record = editions.get(version);
	if (record && JSON.stringify(record.roku) !== JSON.stringify(current.rokuFiles)) throw new Error(`This commit does not rebuild the recorded Roku edition ${version}`);
	if (pointers.length && !record) throw new Error(`Edition ${version} is not recorded: prepare the updates on this commit`);
	const write = (path, data) => {
		mkdirSync(dirname(join(site, path)), { recursive: true });
		writeFileSync(join(site, path), data);
	};
	write(`${version}/manifest.json`, readFileSync(join(current.native, 'manifest.json')));
	const kept = { books: 0, bytes: 0, pictures: 0 };
	for (const [older, { commit, native }] of editions) {
		if (older === version) continue;
		write(`${older}/manifest.json`, manifestText(older, native));
		for (const [path, file] of Object.entries(native)) {
			if (!isHosted(path) || digest(path) === file.sha256) continue;
			if (isRecording(path)) throw new Error(`Edition ${older} streams ${path}, which has changed or gone: restore it, or retire the edition`);
			if (!isBook(path)) {
				kept.pictures++;
				continue;
			}
			write(`${older}/${path}`, bytesFromCommit(commit, path, file.sha256, repository));
			kept.books++;
			kept.bytes += file.bytes;
		}
	}
	for (const { baseline, platform, pointer, text } of pointers) {
		const from = editions.get(baseline);
		if (!from) throw new Error(`Edition ${baseline} is not recorded`);
		const { body, pointer: made } = makePatch(recorded(from), current, platform, pointer.revision);
		if (made.sha256 !== pointer.sha256 || made.bytes !== pointer.bytes) {
			throw new Error(`The ${platform} update for ${baseline} was prepared for another edition: prepare it again with a higher release number`);
		}
		write(`updates/v1/${baseline}/${pointer.sha256}.json`, body);
		write(`updates/v1/${baseline}/${platform}.json`, text);
	}
	return { version, editions: [...new Set([version, ...editions.keys()])], updates: pointers.length, kept };
}

async function checked(url, request, range) {
	const response = await request(url, { redirect: 'error', signal: AbortSignal.timeout(60000), headers: range ? { Range: 'bytes=1-16' } : {} });
	if (response.status !== (range ? 206 : 200)) throw new Error(`${url}: HTTP ${response.status}`);
	return response;
}

/** How long a response may be kept before a device asks again: GitHub Pages keeps everything for 10 minutes. */
export function maxAge(response) {
	const control = response.headers.get('cache-control') ?? '';
	if (/\bno-(?:cache|store)\b/i.test(control)) return 0;
	const age = control.match(/\bmax-age=(\d+)/i)?.[1];
	return age === undefined ? Infinity : Number(age);
}

/**
 * Checks, over HTTP, that every file each edition's packages read resolves on the site the way the apps resolve it,
 * with the recorded SHA-256: recordings (with byte ranges) and pictures from the site's own copy, books from the site
 * or the edition's folder, and both update patches. `live` also compares the pointers, which change last.
 */
export async function verifyHost(site, { current, editions, pointers }, { live = false, request = fetch } = {}) {
	validateOrigin(`${site}/${current}`);
	if (!editions.has(current)) throw new Error(`No inventory for edition ${current}`);
	const fetched = new Map();
	const fetchDigest = url => {
		if (!fetched.has(url)) {
			fetched.set(url, checked(url, request).then(async response => {
				const bytes = Buffer.from(await response.arrayBuffer());
				return { bytes: bytes.length, sha256: sha256(bytes), sample: Buffer.from(bytes.subarray(1, 17)) };
			}, () => null));
		}
		return fetched.get(url);
	};
	const jobs = [];
	for (const [version, files] of editions) {
		jobs.push(async () => {
			const hosted = await checked(`${site}/${version}/manifest.json`, request);
			if (await hosted.text() !== manifestText(version, files)) throw new Error(`Hosted inventory mismatch: ${version}`);
		});
		for (const [path, file] of Object.entries(files)) {
			if (!isHosted(path)) continue;
			jobs.push(async () => {
				const sources = isBook(path) ? [`${site}/${path}`, `${site}/${version}/${path}`] : [`${site}/${path}`];
				for (const url of sources) {
					const found = await fetchDigest(url);
					if (found?.sha256 === file.sha256 && found.bytes === file.bytes) {
						if (isRecording(path)) await checkSeeking(url, found, request);
						return;
					}
					// Every edition shows the site's current picture.
					if (found && !isBook(path) && !isRecording(path) && version !== current) return;
				}
				throw new Error(`Bad hosted file for ${version}: ${path}`);
			});
		}
	}
	for (const { baseline, platform, pointer, text } of pointers) {
		jobs.push(async () => {
			const root = `${site}/updates/v1/${baseline}`;
			const payload = Buffer.from(await (await checked(`${root}/${pointer.sha256}.json`, request)).arrayBuffer());
			const patch = JSON.parse(payload);
			if (payload.length !== pointer.bytes || sha256(payload) !== pointer.sha256 || patch.platform !== platform ||
				patch.baseline !== baseline || patch.revision !== pointer.revision || !editions.has(patch.version)) throw new Error(`Damaged ${platform} update for ${baseline}`);
			if (!live) return;
			const response = await checked(`${root}/${platform}.json`, request);
			if (await response.text() !== text) throw new Error(`The live ${platform} pointer for ${baseline} is not the committed one`);
			if (maxAge(response) > 600) throw new Error(`The ${platform} pointer for ${baseline} may be cached for more than 10 minutes`);
		});
	}
	const seeking = new Set();
	async function checkSeeking(url, found, request) {
		if (seeking.has(url)) return;
		seeking.add(url);
		const sample = await checked(url, request, true);
		if (sample.headers.get('content-range') !== `bytes 1-16/${found.bytes}` ||
			!/^audio\/(mp4|x-m4a)\b/.test(sample.headers.get('content-type') ?? '') ||
			!found.sample.equals(Buffer.from(await sample.arrayBuffer()))) throw new Error(`Broken seeking: ${url}`);
	}
	const pending = [...jobs];
	await Promise.all(Array.from({ length: 6 }, async () => {
		while (pending.length) await pending.shift()();
	}));
	return { editions: editions.size, files: fetched.size, updates: pointers.length };
}

/** The editions to check: every recorded one, and the current one from its local export when it is not yet recorded. */
export function expectedEditions(current, { published = PUBLISHED, built = dist } = {}) {
	const editions = new Map([...readEditions(published)].map(([version, record]) => [version, record.native]));
	if (!editions.has(current)) {
		const directory = join(built, 'content', current);
		verifyExport(directory, current);
		editions.set(current, JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8')).files);
	}
	return { current, editions, pointers: readPointers(published) };
}

if (import.meta.main) {
	const [mode, version, option, ...extra] = process.argv.slice(2);
	if (!/^[a-f0-9]{16}$/.test(version ?? '') || extra.length) throw new Error('Expected pages VERSION SITE-FOLDER, or verify VERSION [--live]');
	if (mode === 'pages' && option) {
		console.log(JSON.stringify(assembleEditions(resolve(option), snapshot(dist, version))));
	} else if (mode === 'verify' && (!option || option === '--live')) {
		const site = process.env.OREMUS_SITE_URL || SITE;
		const result = await verifyHost(site, expectedEditions(version), { live: option === '--live' });
		console.log(`Verified ${result.files} hosted files for ${result.editions} editions and ${result.updates} update files${option ? ', with the live pointers' : ''} at ${site}.`);
	} else throw new Error('Expected pages VERSION SITE-FOLDER, or verify VERSION [--live]');
}
