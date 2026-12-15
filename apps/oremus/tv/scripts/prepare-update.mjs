import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkBooks } from '@oremus/content/check-books';
import { checkChant } from '@oremus/content/check-chant';
import { inventory, streamConfig, verifyExport } from './delivery.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const versionPattern = /^[a-f0-9]{16}$/;
const nativePath = /^(family-prayers|content\/(calendar\/\d{4}|stories|pictures|(?:missal|office|full-mass)\/[\w-]+))\.json$/;
const rokuPath = /^(meditations|content\/(calendar\/\d{4}|[\w-]+))\.json$/;

function snapshot(dist, version) {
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

export function makePatch(from, to, platform, revision) {
	if (!['native', 'roku'].includes(platform)) throw new Error('Invalid platform');
	const previous = from[`${platform}Files`];
	const next = to[`${platform}Files`];
	const files = {};
	for (const path of Object.keys(next)) {
		if (previous[path]?.sha256 === next[path].sha256) continue;
		if (platform === 'roku' && !previous[path]) throw new Error(`New app package required: ${path}`);
		if (platform === 'native' && previous[path] && /^media\/(?:[\w-]+\/)?[\w-]+\.(jpg|mp3)$/.test(path) && !path.endsWith('/angelus-bells.mp3')) continue;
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

export function prepareUpdate(dist, baseline, target, revision) {
	if (![baseline, target].every(value => versionPattern.test(value)) || !Number.isInteger(revision) || revision < 1 || revision > 2147483647) {
		throw new Error('Expected installed version, target version and a positive 32-bit release number');
	}
	const from = snapshot(dist, baseline);
	const to = target === baseline ? from : snapshot(dist, target);
	checkChant(to.native);
	const directory = join(dist, 'updates/v1', baseline);
	const changes = ['native', 'roku'].map(platform => {
		const patch = makePatch(from, to, platform, revision);
		const path = join(directory, `${platform}.json`);
		if (existsSync(path)) {
			const prior = read(path);
			if (prior.revision > revision || (prior.revision === revision && prior.sha256 !== patch.pointer.sha256)) throw new Error('Increase the release number, including for rollback');
		}
		return { ...patch, path };
	});
	mkdirSync(directory, { recursive: true });
	for (const { body, pointer } of changes) writeFileSync(join(directory, `${pointer.sha256}.json`), body);
	for (const { pointer, path } of changes) writeFileSync(path, JSON.stringify(pointer));
	return directory;
}

if (import.meta.main) {
	const [baseline, target, revision] = process.argv.slice(2);
	console.log(prepareUpdate(join(import.meta.dirname, '../dist'), baseline, target, Number(revision)));
}
