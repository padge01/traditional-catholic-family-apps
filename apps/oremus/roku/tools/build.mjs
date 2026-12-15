import { execFileSync } from 'node:child_process';
import { rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stage } from './stage.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const zip = join(root, 'out/oremus.zip');
rmSync(zip, { force: true });
const channel = await stage(root);
execFileSync('bsc', ['--root-dir', channel, '--files', '**/*', '--out-file', zip], { cwd: channel, stdio: 'inherit' });
const bytes = statSync(zip).size;
if (bytes >= 4_000_000) {
	rmSync(zip);
	throw new Error(`Roku package exceeds size budget: ${bytes} bytes`);
}
console.log(`out/oremus.zip: ${bytes} bytes`);
