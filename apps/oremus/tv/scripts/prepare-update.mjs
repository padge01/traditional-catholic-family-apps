import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkBooks } from '@oremus/content/check-books';
import { checkChant } from '@oremus/content/check-chant';
import { inventory, streamConfig, verifyExport } from './delivery.mjs';
import { committedSource, isRecording, PUBLISHED, readEditions, recordEdition, versionPattern } from './published.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const nativePath = /^(family-prayers|content\/(calendar\/\d{4}|stories|pictures|(?:missal|office|full-mass)\/[\w-]+))\.json$/;
const rokuPath = /^(meditations|content\/(calendar\/\d{4}|[\w-]+))\.json$/;

/** A connected edition built here: its export (dist/content/<version>) and its Roku snapshot (dist/roku/<version>). */
export function snapshot(dist, version) {
	const native = join(dist, 'content', version);
	const roku = join(dist, 'roku', version);
	verifyExport(native, version);
	checkBooks(native);
	const release = read(join(native, 'manifest.json'));
	const files = inventory(roku);
	delete files['inventory.json'];
	if (JSON.stringify(files) !== JSON.stringify(read(join(roku, 'inventory.json')))) throw new Error('Damaged Roku snapshot');
	if (!release.files['family-prayers.json'] || !files['content/hashes.json']) throw new Error('Rebuild both connected editions for updates');
	const prayers = read(join(native, 'family-prayers.json'));
	if (!prayers.angelus || !prayers['regina-caeli'] || Object.keys(prayers).length !== 21) throw new Error('Incompatible prayer book');
	return { native, roku, release, nativeFiles: release.files, rokuFiles: files };
}

/** An edition known from its record: enough to prepare a patch from it. */
const recorded = record => ({ release: { version: record.version, files: record.native }, nativeFiles: record.native, rokuFiles: record.roku });

export function makePatch(from, to, platform, revision) {
	if (!['native', 'roku'].includes(platform)) throw new Error('Invalid platform');
	const previous = from[`${platform}Files`];
	const next = to[`${platform}Files`];
	const files = {};
	for (const path of Object.keys(next)) {
		if (previous[path]?.sha256 === next[path].sha256) continue;
		if (platform === 'roku' && !previous[path]) throw new Error(`New app package required: ${path}`);
		// The site keeps one copy of each picture and recording for every edition. A replaced picture is shown by every
		// edition at once (packages keep their previews); a recording, checked by SHA-256 and timed by cues, never changes.
		if (platform === 'native' && previous[path] && /^media\/(?:[\w-]+\/)?[\w-]+\.jpg$/.test(path)) continue;
		if (platform === 'native' && previous[path] && isRecording(path) && !path.endsWith('/angelus-bells.m4a')) {
			throw new Error(`Recordings never change in place: give the new ${path} another name, in a new package`);
		}
		if (!(platform === 'native' ? nativePath : rokuPath).test(path)) throw new Error(`New app package required: ${path}`);
		const text = readFileSync(join(to[platform], path), 'utf8');
		JSON.parse(text);
		files[path] = text;
	}
	for (const path of Object.keys(previous)) {
		if (!next[path] && !/^content\/(missal|full-mass|office)\//.test(path)) throw new Error(`New app package required: ${path}`);
	}
	const { version } = to.release;
	const tracks = platform === 'native' ? streamConfig(to.release, `/${version}`).tracks : undefined;
	const patch = { platform, baseline: from.release.version, version, revision, files, tracks };
	const body = JSON.stringify(patch).replace(/[\u007f-\uffff]/g, char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
	if (body.length > (platform === 'native' ? 8 : 2) * 1024 ** 2) throw new Error(`Update too large for ${platform}; ship a new app package`);
	const sha256 = createHash('sha256').update(body).digest('hex');
	return { body, pointer: { revision, bytes: body.length, sha256 } };
}

/**
 * Prepares the update offered to packages built with `baseline`: patches in dist/updates/v1/<baseline>/ to look at, and
 * the pointers in published/updates/v1/<baseline>/ to commit. Both editions are recorded in published/editions/ (the
 * target from this commit), so the Pages build can keep what their packages and devices read.
 */
export function prepareUpdate(dist, baseline, target, revision, { published = PUBLISHED, commit = committedSource } = {}) {
	if (![baseline, target].every(value => versionPattern.test(value)) || !Number.isInteger(revision) || revision < 1 || revision > 2147483647) {
		throw new Error('Expected installed version, target version and a positive 32-bit release number');
	}
	const editions = readEditions(published);
	if (!editions.has(baseline) && baseline !== target) {
		throw new Error(`Edition ${baseline} is not recorded: run prepare-update ${baseline} ${baseline} 1 on the commit its packages were built from`);
	}
	const to = snapshot(dist, target);
	const from = baseline === target ? to : recorded(editions.get(baseline));
	checkChant(to.native);
	const directory = join(dist, 'updates/v1', baseline);
	const pointers = join(published, 'updates/v1', baseline);
	const changes = ['native', 'roku'].map(platform => {
		const patch = makePatch(from, to, platform, revision);
		for (const path of [join(pointers, `${platform}.json`), join(directory, `${platform}.json`)]) {
			if (!existsSync(path)) continue;
			const prior = read(path);
			if (prior.revision > revision || (prior.revision === revision && prior.sha256 !== patch.pointer.sha256)) throw new Error('Increase the release number, including for rollback');
		}
		return patch;
	});
	recordEdition(published, { version: target, nativeFiles: to.nativeFiles, rokuFiles: to.rokuFiles }, () => commit(to.nativeFiles));
	mkdirSync(directory, { recursive: true });
	mkdirSync(pointers, { recursive: true });
	for (const { body, pointer } of changes) writeFileSync(join(directory, `${pointer.sha256}.json`), body);
	for (const [index, platform] of ['native', 'roku'].entries()) {
		for (const folder of [directory, pointers]) writeFileSync(join(folder, `${platform}.json`), JSON.stringify(changes[index].pointer));
	}
	return directory;
}

if (import.meta.main) {
	const [baseline, target, revision] = process.argv.slice(2);
	const directory = prepareUpdate(join(import.meta.dirname, '../dist'), baseline, target, Number(revision));
	console.log(`Patches: ${directory}\nCommit: ${relative(process.cwd(), PUBLISHED)}`);
}
