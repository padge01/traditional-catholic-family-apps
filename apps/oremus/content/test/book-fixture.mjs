import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function writeBookFixture(books) {
	for (const folder of ['calendar', 'full-mass', 'office']) mkdirSync(join(books, folder), { recursive: true });
	const digest = text => createHash('sha256').update(text).digest('hex').slice(0, 16);
	const hash = digest('[]');
	const book = '{"lines":[],"rows":[]}';
	const office = `common-${digest(book)}`;
	writeFileSync(join(books, `office/${office}.json`), book);
	writeFileSync(join(books, `full-mass/${hash}.json`), '[]');
	writeFileSync(join(books, 'full-mass/index.json'), JSON.stringify({ pages: [hash] }));
	for (let year = 2026; year <= 2040; year++) {
		writeFileSync(join(books, `calendar/${year}.json`), '{}');
		for (let month = 1; month <= 12; month++) {
			writeFileSync(join(books, `office/${year}-${String(month).padStart(2, '0')}.json`), JSON.stringify({ common: [office] }));
		}
	}
}
