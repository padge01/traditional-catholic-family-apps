/**
 * Serves the pictures (`content/media`, in git) as `/media`: `public/media` is a link to that folder, made before the
 * dev server starts, so a fresh checkout has every picture without a copy of its own.
 */
import { lstatSync, symlinkSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const pub = join(dirname(fileURLToPath(import.meta.url)), '../public');
const dst = join(pub, 'media');
const src = join(pub, '../../content/media');
const target = relative(pub, src);

const found = lstatSync(dst, { throwIfNoEntry: false });
if (found && !found.isSymbolicLink()) throw new Error('Refusing to replace an existing media file or directory');
if (!found) symlinkSync(target, dst, 'dir');
