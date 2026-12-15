import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function checkBooks(root) {
	const read = path => readFileSync(join(root, 'content', path), 'utf8');
	const expected = new Set(['full-mass/index.json']);
	function dictionary(folder, name, prefix = '') {
		const path = `${folder}/${name}.json`;
		if (typeof name !== 'string' || !name.startsWith(prefix) || !/^[a-f0-9]{16}$/.test(name.slice(prefix.length))) throw new Error(`Invalid dictionary: ${path}`);
		if (expected.has(path)) return;
		const hash = createHash('sha256').update(read(path)).digest('hex').slice(0, 16);
		if (name !== prefix + hash) throw new Error(`Damaged dictionary: ${path}`);
		expected.add(path);
	}
	const index = JSON.parse(read('full-mass/index.json'));
	if (!Array.isArray(index.pages) || !index.pages.length) throw new Error('Empty full Mass index');
	for (const page of index.pages) dictionary('full-mass', page);
	for (let year = 2026; year <= 2040; year++) {
		for (let month = 1; month <= 12; month++) {
			const path = `office/${year}-${String(month).padStart(2, '0')}.json`;
			const { common } = JSON.parse(read(path));
			if (!Array.isArray(common) || !common.length) throw new Error(`Invalid dictionary: ${path}`);
			for (const name of common) dictionary('office', name, 'common-');
			expected.add(path);
		}
	}
	for (const folder of ['office', 'full-mass']) {
		for (const file of readdirSync(join(root, 'content', folder))) {
			if (!expected.has(`${folder}/${file}`)) throw new Error(`Unexpected book: ${folder}/${file}`);
		}
	}
}
