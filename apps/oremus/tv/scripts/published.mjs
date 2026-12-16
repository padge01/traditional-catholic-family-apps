/**
 * The record of what published TV and Roku packages and updates use, kept in the repository (`apps/oremus/tv/published`)
 * so that any checkout, including the Pages workflow, can rebuild everything the site must hold for them:
 *
 * - `editions/<version>.json`: each edition a package was built with or an update moved to: its file inventories (native
 *   and Roku) and the commit whose tree holds its books.
 * - `updates/v1/<baseline>/native.json` and `roku.json`: the update pointers offered to packages built with `<baseline>`.
 *   The Pages build makes the patches they name again and refuses any that does not match.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const PUBLISHED = resolve(import.meta.dirname, '../published');
export const REPOSITORY = resolve(import.meta.dirname, '../../../..');
export const versionPattern = /^[a-f0-9]{16}$/;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const read = path => JSON.parse(readFileSync(path, 'utf8'));

/** The files a connected package reads from the site: the recordings and pictures, and Roku's Mass and Office books. */
export const isHosted = path => /^media\/(?:[\w-]+\/)*[\w-]+\.(?:jpg|m4a)$/.test(path) || /^content\/(?:missal|office|full-mass)\/[\w-]+\.json$/.test(path);
export const isRecording = path => /\.m4a$/.test(path);
export const isBook = path => path.startsWith('content/');
/** Where a hosted file is kept in the repository. */
export const sourceOf = path => (path.startsWith('media/') ? `apps/oremus/content/${path}` : `apps/oremus/web/public/${path}`);
/** An edition's manifest.json, exactly as the export writes it. */
export const manifestText = (version, files) => JSON.stringify({ version, files });

export function readEditions(published = PUBLISHED) {
	const folder = join(published, 'editions');
	const editions = new Map();
	for (const name of existsSync(folder) ? readdirSync(folder).sort() : []) {
		const record = read(join(folder, name));
		if (name !== `${record.version}.json` || !versionPattern.test(record.version) || !/^[a-f0-9]{40}$/.test(record.commit) ||
			typeof record.native !== 'object' || typeof record.roku !== 'object') throw new Error(`Damaged edition record: ${name}`);
		if (sha256(JSON.stringify(record.native)).slice(0, 16) !== record.version) throw new Error(`Edition record ${name} does not match its version`);
		editions.set(record.version, record);
	}
	return editions;
}

export function readPointers(published = PUBLISHED) {
	const folder = join(published, 'updates/v1');
	const pointers = [];
	for (const baseline of existsSync(folder) ? readdirSync(folder).sort() : []) {
		if (!versionPattern.test(baseline)) throw new Error(`Unexpected update folder: ${baseline}`);
		for (const platform of ['native', 'roku']) {
			const path = join(folder, baseline, `${platform}.json`);
			if (!existsSync(path)) throw new Error(`Missing ${platform} pointer for ${baseline}`);
			const text = readFileSync(path, 'utf8');
			const pointer = JSON.parse(text);
			if (!Number.isInteger(pointer.revision) || pointer.revision < 1 || !Number.isInteger(pointer.bytes) || !/^[a-f0-9]{64}$/.test(pointer.sha256)) {
				throw new Error(`Damaged ${platform} pointer for ${baseline}`);
			}
			pointers.push({ baseline, platform, pointer, text });
		}
	}
	return pointers;
}

/**
 * The commit whose tree holds an edition's books and recordings: HEAD, as long as those files are committed and match.
 * Record an edition only from the commit you will tag; a commit later rewritten leaves its books unreachable.
 */
export function committedSource(files, repository = REPOSITORY) {
	const git = (...args) => execFileSync('git', args, { cwd: repository, encoding: 'utf8' }).trim();
	if (git('status', '--porcelain', '--', 'apps/oremus/web/public/content', 'apps/oremus/content/media')) {
		throw new Error('Commit the content before recording an edition.');
	}
	for (const [path, file] of Object.entries(files)) {
		if (!isHosted(path)) continue;
		if (sha256(readFileSync(join(repository, sourceOf(path)))) !== file.sha256) throw new Error(`The export is stale: ${path}`);
	}
	return git('rev-parse', 'HEAD');
}

/** Records an edition once; a version is never recorded again with other files. */
export function recordEdition(published, { version, nativeFiles, rokuFiles }, commit) {
	const path = join(published, 'editions', `${version}.json`);
	if (existsSync(path)) {
		const record = read(path);
		if (JSON.stringify(record.native) !== JSON.stringify(nativeFiles) || JSON.stringify(record.roku) !== JSON.stringify(rokuFiles)) {
			throw new Error(`Edition ${version} was recorded with other files`);
		}
		return path;
	}
	mkdirSync(join(published, 'editions'), { recursive: true });
	writeFileSync(path, `${JSON.stringify({ version, commit: commit(), native: nativeFiles, roku: rokuFiles }, null, '\t')}\n`);
	return path;
}

/** A recorded file's bytes from the commit that holds it, fetching that one commit if this checkout lacks it. */
export function bytesFromCommit(commit, path, expected, repository = REPOSITORY) {
	const git = args => execFileSync('git', args, { cwd: repository, maxBuffer: 256 * 1024 ** 2 });
	try {
		git(['cat-file', '-e', `${commit}^{commit}`]);
	} catch {
		git(['fetch', '--quiet', '--no-tags', '--depth=1', 'origin', commit]);
	}
	const bytes = git(['show', `${commit}:${sourceOf(path)}`]);
	if (sha256(bytes) !== expected) throw new Error(`Commit ${commit} does not hold the recorded ${path}`);
	return bytes;
}
