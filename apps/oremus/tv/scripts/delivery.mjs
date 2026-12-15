import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { isPublicSound } from '@oremus/content/check-chant';

export function validateOrigin(value) {
	if (!/^https:\/\/(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[\w-]+)*\/[a-f0-9]{16}$/.test(value)) {
		throw new Error('OREMUS_CONTENT_URL must be an HTTPS base ending in the exported version (no trailing slash).');
	}
	const { hostname } = new URL(value);
	if (/\.(local|internal|localhost|lan|home|ts\.net|home\.arpa)$/.test(hostname)) throw new Error('Use a public content host.');
}

/** The family's own server (the website's image): a plain address on the home network, never committed to the repository. */
export function validateHomeOrigin(value) {
	if (!/^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?(?:\/[\w-]+)*$/.test(value ?? '')) {
		throw new Error('Set OREMUS_HOME_MEDIA_URL to the home server, such as http://oremus.example:8075 (no trailing slash).');
	}
	return value;
}

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export function inventory(root) {
	if (!lstatSync(root).isDirectory()) throw new Error('Expected a real asset directory');
	const files = {};
	for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
		if (entry.isDirectory()) continue;
		const file = join(entry.parentPath, entry.name);
		const path = relative(root, file).split(sep).join('/');
		if (!entry.isFile()) throw new Error(`Unexpected public asset: ${path}`);
		const bytes = readFileSync(file);
		files[path] = { bytes: bytes.length, sha256: hash(bytes) };
	}
	return Object.fromEntries(Object.keys(files).sort().map(path => [path, files[path]]));
}

export function manifest(root) {
	const files = inventory(root);
	return { version: hash(JSON.stringify(files)).slice(0, 16), files };
}

export function verifyExport(root, version) {
	const files = inventory(root);
	const metadata = files['manifest.json'];
	delete files['manifest.json'];
	if (hash(JSON.stringify(files)).slice(0, 16) !== version || metadata?.sha256 !== hash(JSON.stringify({ version, files }))) {
		throw new Error('Content export does not match the requested version.');
	}
}

export function verifyFiles(root, expected) {
	const actual = inventory(root);
	for (const path of new Set([...Object.keys(expected), ...Object.keys(actual)])) {
		if (expected[path]?.sha256 !== actual[path]?.sha256) throw new Error(`Unexpected public asset or digest: ${path}`);
	}
}

/** The public recordings a streaming build leaves out: all but the bells, which ring without a network. */
export const isStreamed = path => isPublicSound(path) && path !== 'media/sounds/angelus-bells.m4a';

export function streamConfig({ version, files }, base) {
	if (!base.endsWith(`/${version}`)) throw new Error(`Content version mismatch. Expected ${version}.`);
	const tracks = Object.fromEntries(Object.entries(files).filter(([path]) => isStreamed(path)));
	return { base, tracks };
}
