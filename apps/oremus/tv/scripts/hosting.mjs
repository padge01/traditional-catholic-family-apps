import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { inventory, validateOrigin, verifyExport } from './delivery.mjs';

const dist = resolve(import.meta.dirname, '../dist');
const web = resolve(import.meta.dirname, '../../web');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const isRecording = path => /\.(m4a|mp3)$/.test(path);

export function siteRules(base, paths) {
	validateOrigin(base);
	const audio = paths.filter(isRecording);
	if (!audio.length || audio.some(path => !/^media\/sounds\/[\w-]+\.m4a$/.test(path))) throw new Error('Unexpected recording paths');
	const routes = ['mass', 'office', 'calendar', 'jesse-tree'];
	return [
		...audio.map(path => `/${path} ${base}/${path} 302`),
		...routes.flatMap(route => [`/${route} /__spa-fallback.html 200`, `/${route}/ /__spa-fallback.html 200`])
	].join('\n') + '\n';
}

function prepareSite(base, files) {
	execFileSync(process.execPath, ['scripts/public-site.mjs', 'verify'], { cwd: web });
	const client = join(web, 'build/client');
	const site = inventory(client);
	for (const [path, entry] of Object.entries(files)) {
		if (/^(media\/|content\/|initials\/|chant\.json$)/.test(path) && site[path]?.sha256 !== entry.sha256) throw new Error(`Stale website: ${path}`);
	}
	for (const [path, entry] of Object.entries(site)) {
		if (/^(media\/|content\/|initials\/)/.test(path) && !files[path]) throw new Error(`Missing export: ${path}`);
		if (!isRecording(path) && entry.bytes > 25 * 1024 ** 2) throw new Error(`Oversize site file: ${path}`);
	}
	const rules = siteRules(base, Object.keys(site));
	const pages = join(dist, 'pages');
	mkdirSync(pages, { recursive: true });
	const output = mkdtempSync(join(pages, `${base.slice(-16)}-`));
	try {
		cpSync(client, output, { recursive: true, filter: path => !isRecording(relative(client, path)) });
		writeFileSync(join(output, '_redirects'), rules);
		writeFileSync(join(output, '_headers'), '/*\n  Cache-Control: no-cache\n  X-Content-Type-Options: nosniff\n');
		writeFileSync(join(output, '404.html'), '<!doctype html><title>Not found</title><h1>Not found</h1>');
		return output;
	} catch (error) {
		rmSync(output, { recursive: true, force: true });
		throw error;
	}
}

async function checked(url, request, range) {
	const response = await request(url, { redirect: 'error', signal: AbortSignal.timeout(60000), headers: range ? { Range: 'bytes=1-16' } : {} });
	if (response.status !== (range ? 206 : 200)) throw new Error(`${url}: HTTP ${response.status}`);
	return response;
}

export async function verifyHost(base, directory, updates, live, request = fetch) {
	validateOrigin(base);
	const manifest = readFileSync(join(directory, 'manifest.json'));
	const hosted = await checked(`${base}/manifest.json`, request);
	if (!manifest.equals(Buffer.from(await hosted.arrayBuffer()))) throw new Error('Hosted inventory mismatch');
	const entries = Object.entries(JSON.parse(manifest).files);
	const pending = [...entries];
	async function worker() {
		while (pending.length) {
			const [path, file] = pending.pop();
			const url = `${base}/${path}`;
			const response = await checked(url, request);
			const data = Buffer.from(await response.arrayBuffer());
			if (data.length !== file.bytes || sha256(data) !== file.sha256) throw new Error(`Bad hosted file: ${path}`);
			if (isRecording(path)) {
				const sample = await checked(url, request, true);
				if (sample.headers.get('content-range') !== `bytes 1-16/${file.bytes}` ||
					!/^audio\/(mp4|x-m4a)\b/.test(sample.headers.get('content-type') ?? '') ||
					!data.subarray(1, 17).equals(Buffer.from(await sample.arrayBuffer()))) throw new Error(`Broken seeking: ${path}`);
			}
		}
	}
	await Promise.all(Array.from({ length: 4 }, worker));
	for (const platform of ['native', 'roku']) {
		const local = readFileSync(join(updates, `${platform}.json`));
		const pointer = JSON.parse(local);
		if (!/^[a-f0-9]{64}$/.test(pointer.sha256)) throw new Error('Bad local digest');
		const body = readFileSync(join(updates, `${pointer.sha256}.json`));
		const patch = JSON.parse(body);
		if (body.length !== pointer.bytes || sha256(body) !== pointer.sha256 || patch.revision !== pointer.revision ||
			patch.platform !== platform || !base.endsWith(`/${patch.version}`) || !/^[a-f0-9]{16}$/.test(patch.baseline) ||
			!updates.endsWith(`/${patch.baseline}`)) throw new Error('Inconsistent local update');
		const root = `${base.slice(0, -16)}updates/v1/${patch.baseline}`;
		const payload = await checked(`${root}/${pointer.sha256}.json`, request);
		if (!body.equals(Buffer.from(await payload.arrayBuffer()))) throw new Error(`Damaged ${platform} update`);
		if (!live) continue;
		const response = await checked(`${root}/${platform}.json`, request);
		if (!local.equals(Buffer.from(await response.arrayBuffer())) || !/\bno-(cache|store)\b/i.test(response.headers.get('cache-control') ?? '')) {
			throw new Error(`Stale or cacheable ${platform} pointer`);
		}
	}
	return entries.length;
}

if (import.meta.main) {
	const [mode, baseline, flag, ...extra] = process.argv.slice(2);
	const base = process.env.OREMUS_CONTENT_URL;
	validateOrigin(base);
	const directory = join(dist, 'content', base.slice(-16));
	verifyExport(directory, base.slice(-16));
	if (mode === 'prepare' && !baseline) {
		console.log(`Local Pages directory: ${prepareSite(base, JSON.parse(readFileSync(join(directory, 'manifest.json'))).files)}`);
	} else if (mode === 'verify' && /^[a-f0-9]{16}$/.test(baseline) && (!flag || flag === '--live') && !extra.length) {
		const count = await verifyHost(base, directory, join(dist, 'updates/v1', baseline), flag === '--live');
		console.log(`Verified ${count} hosted files and both updates${flag ? ' with live pointers' : ' without checking pointers'}.`);
	} else throw new Error('Expected prepare or verify BASELINE [--live]');
}
