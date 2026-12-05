// Links the media folder into public/media, so the dev server and the build serve the books' pictures and recordings.
// The folder is STORYBOOK_MEDIA, or ~/.cache/family-tv-media/storybook. Media is never in git: with no folder (a public
// checkout, CI) this does nothing and the app is built without it.
import { existsSync, lstatSync, readlinkSync, symlinkSync, unlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = resolve(process.env.STORYBOOK_MEDIA || join(homedir(), '.cache/family-tv-media/storybook'));
const link = join(dirname(fileURLToPath(import.meta.url)), '../public/media');

if (!existsSync(source)) process.exit(0);

let current = null;
try {
	const stat = lstatSync(link);
	if (!stat.isSymbolicLink()) {
		console.log('public/media is a real folder; leaving it as it is.');
		process.exit(0);
	}
	current = readlinkSync(link);
} catch {
	// No link yet.
}
if (current === source) process.exit(0);
if (current !== null) unlinkSync(link);
symlinkSync(source, link, 'dir');
console.log('public/media now links to the media folder.');
