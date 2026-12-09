/**
 * Serves the pictures (`content/media`, in git) as `/media`: `public/media` is a link to that folder, made before the
 * site is run or built, so a fresh checkout has every picture without a copy of its own.
 */
import { lstatSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const pub = join(dirname(fileURLToPath(import.meta.url)), '../public');
const dst = join(pub, 'media');
const src = join(pub, '../../content/media');
const target = relative(pub, src);

const found = lstatSync(dst, { throwIfNoEntry: false });
if (!found?.isSymbolicLink()) {
	// A copy left by an older build: replaced by the link.
	if (found) rmSync(dst, { recursive: true, force: true });
	symlinkSync(target, dst, 'dir');
}
