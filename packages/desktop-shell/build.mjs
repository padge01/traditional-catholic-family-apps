#!/usr/bin/env node
/**
 * Builds an app's desktop version (macOS, Windows or Linux: whichever this machine is) with the
 * one shared Tauri wrapper in src-tauri/:
 *
 *   node packages/desktop-shell/build.mjs apps/storybook             # stage, then `tauri build`
 *   node packages/desktop-shell/build.mjs apps/storybook --stage     # stage only (CI: tauri-action builds)
 *   node packages/desktop-shell/build.mjs apps/storybook -- --target aarch64-apple-darwin
 *
 * Staging puts the app's static build and media in src-tauri/www, makes the icons from the app's
 * static/icon-512.png, and writes src-tauri/app.conf.json (name, identifier, version, update feed)
 * from family-app.json, which `tauri build --config` merges over src-tauri/tauri.conf.json.
 *
 * Updates are signed with our own updater key, kept outside the repo: TAURI_SIGNING_PRIVATE_KEY and
 * TAURI_SIGNING_PRIVATE_KEY_PASSWORD from the environment (CI secrets), or locally
 * ~/.config/family-apps/tauri-updater.key and tauri-updater.password.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stageWeb } from '@family/web-shell/stage';

const crate = join(dirname(fileURLToPath(import.meta.url)), 'src-tauri');
const argv = process.argv.slice(2);
const dashdash = argv.indexOf('--');
const tauriArgs = dashdash >= 0 ? argv.slice(dashdash + 1) : [];
const own = dashdash >= 0 ? argv.slice(0, dashdash) : argv;
const appDir = resolve(own.find((a) => !a.startsWith('--')) ?? fail('Usage: build.mjs apps/<app> [--stage] [-- tauri args]'));
const stageOnly = own.includes('--stage');
const slug = basename(appDir);
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });

// 1. The static web app and its media.
rmSync(join(crate, 'www'), { recursive: true, force: true });
const app = await stageWeb(appDir, join(crate, 'www'));

// 2. Icons for every platform, from the app's own icon.
run('npx', ['tauri', 'icon', join(appDir, 'static/icon-512.png'), '--output', join(crate, 'icons')], { cwd: crate });

// 3. This app's name, identifier, version and update feed.
const count = execFileSync('git', ['rev-list', '--count', 'HEAD'], { cwd: appDir }).toString().trim();
const key = signingKey();
const conf = {
	productName: app.shortName ?? app.name,
	mainBinaryName: slug,
	version: `3.${count}.0`,
	identifier: app.desktop.identifier,
	bundle: { createUpdaterArtifacts: Boolean(key) },
	plugins: {
		updater: { endpoints: [`https://github.com/${app.desktop.releases}/releases/latest/download/latest.json`] }
	}
};
writeFileSync(join(crate, 'app.conf.json'), JSON.stringify(conf, null, '\t') + '\n');
console.log(`[desktop] staged ${conf.productName} ${conf.version} in ${crate}`);
if (process.env.GITHUB_OUTPUT) {
	const [owner, repo] = app.desktop.releases.split('/');
	const out = { name: conf.productName, version: conf.version, owner, repo };
	appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(out).map(([k, v]) => `${k}=${v}\n`).join(''));
}
if (!key) console.warn('[desktop] no updater key: building without update files (see README)');

// 4. Build, unless CI's tauri-action does it.
if (!stageOnly) {
	run('npx', ['tauri', 'build', '--config', join(crate, 'app.conf.json'), ...tauriArgs], {
		cwd: crate,
		env: { ...process.env, ...(key ?? {}) }
	});
}

function signingKey() {
	if (process.env.TAURI_SIGNING_PRIVATE_KEY) return {};
	const dir = join(homedir(), '.config/family-apps');
	const file = join(dir, 'tauri-updater.key');
	if (!existsSync(file)) return null;
	const password = join(dir, 'tauri-updater.password');
	return {
		TAURI_SIGNING_PRIVATE_KEY: readFileSync(file, 'utf8').trim(),
		TAURI_SIGNING_PRIVATE_KEY_PASSWORD: existsSync(password) ? readFileSync(password, 'utf8').trim() : ''
	};
}

function fail(msg) {
	console.error(`[desktop] ${msg}`);
	process.exit(1);
}
