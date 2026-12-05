import { existsSync, mkdirSync, symlinkSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const tvRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(tvRoot, 'public');
const webPublic = join(tvRoot, '../web/public');

mkdirSync(pub, { recursive: true });
for (const folder of ['content', 'media', 'initials']) {
	const dst = join(pub, folder);
	const src = join(webPublic, folder);
	if (!existsSync(dst) && existsSync(src)) {
		symlinkSync(relative(pub, src), dst, 'dir');
	}
}
