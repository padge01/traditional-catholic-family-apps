#!/usr/bin/env node
/**
 * Builds an app's Android TV APK with the shared shell, without Gradle:
 *
 *   node packages/android-shell/build.mjs apps/storybook            # bundled, works offline
 *   node packages/android-shell/build.mjs apps/storybook --url http://home.local:8074/?tv
 *                                                                    # a thin APK that opens the server
 *   node packages/android-shell/build.mjs apps/storybook --lite https://example.org/storybook
 *                                                                    # the app inside, all media fetched from there
 *   node packages/android-shell/build.mjs apps/storybook --lite https://example.org/storybook --stream _listen/audio
 *                                                                    # the media inside too, except the folders named
 *
 * Media folders with "compact" settings in family-app.json are bundled as their smaller copies
 * (packages/web-shell/compact.js).
 *
 * The app supplies family-app.json ("android": package, port) and android/res (icon, TV banner). Writes
 * apps/<app>/android/out/<app>.apk. Never installs anything.
 *
 * Signing uses your own key, read from the environment or from a file outside the repo:
 *   ANDROID_KEYSTORE, ANDROID_KEYSTORE_PASS, ANDROID_KEY_ALIAS (default "tv"), ANDROID_KEY_PASS
 *   or ~/.config/family-apps/android-signing/<app>.env with the same KEY=value lines.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { expandHome, readApp, stageWeb } from '@family/web-shell/stage';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const shell = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const appDir = resolve(args.find((a) => !a.startsWith('--')) ?? fail('Usage: build.mjs apps/<app> [--url URL | --lite REMOTE_BASE [--stream FOLDERS] [--pack-url ZIP_URL] [--out FILE]]'));
const urlFlag = args.indexOf('--url');
const remote = urlFlag >= 0 ? args[urlFlag + 1] : undefined;
const liteFlag = args.indexOf('--lite');
const liteBase = liteFlag >= 0 ? args[liteFlag + 1] : undefined;
const streamFlag = args.indexOf('--stream');
/** With --lite: only these folders under media/ are left out and fetched; the rest of the media stays inside. */
const streamed = streamFlag >= 0 ? args[streamFlag + 1].split(',') : undefined;
const packFlag = args.indexOf('--pack-url');
const packUrl = packFlag >= 0 ? args[packFlag + 1] : undefined;
const outFlag = args.indexOf('--out');
const outFile = outFlag >= 0 ? args[outFlag + 1] : undefined;
const buildAab = args.includes('--aab');
const appName = basename(appDir);
const app = readApp(appDir);
const conf = { start: '/?tv', ...app.android };

const sdk = process.env.ANDROID_HOME ?? join(homedir(), 'Library/Android/sdk');
const javaHome = process.env.JAVA_HOME ?? '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home';
const buildTools = join(sdk, 'build-tools', conf.buildTools ?? '35.0.0');
const androidJar = join(sdk, 'platforms', `android-${conf.platform ?? 35}`, 'android.jar');
const env = { ...process.env, JAVA_HOME: javaHome, PATH: `${join(javaHome, 'bin')}:${process.env.PATH}` };
const run = (cmd, argv, opts = {}) => execFileSync(cmd, argv, { stdio: 'inherit', env, ...opts });

const out = join(appDir, 'android/out');
mkdirSync(out, { recursive: true });
for (const d of ['gen', 'classes', 'dex', 'assets', 'res.zip', 'app.unsigned.apk', 'app.aligned.apk', 'AndroidManifest.xml']) {
	rmSync(join(out, d), { recursive: true, force: true });
}
for (const d of ['gen', 'classes', 'dex', 'assets/www']) mkdirSync(join(out, d), { recursive: true });

// 1. The static web app and its media, unless this APK just opens a server.
if (!remote) {
	await stageWeb(appDir, join(out, 'assets/www'), { compact: true });
	for (const skip of conf.exclude ?? []) rmSync(join(out, 'assets/www', skip), { recursive: true, force: true });
	if (liteBase) {
		const heavy = streamed ? streamed.map((name) => join('media', name)) : ['media', 'breviary', 'missal'];
		for (const name of heavy) rmSync(join(out, 'assets/www', name), { recursive: true, force: true });
		const lines = [liteBase.replace(/\/+$/, ''), ...(packUrl ? [packUrl.trim()] : [])];
		writeFileSync(join(out, 'assets/www/remote-base.txt'), `${lines.join('\n')}\n`);
	}
}

// 2. The manifest, from the shared template.
const start = remote ?? `http://127.0.0.1:${conf.port}${conf.start ?? '/?tv'}`;
const manifest = readFileSync(join(shell, 'AndroidManifest.template.xml'), 'utf8')
	.replaceAll('{{package}}', conf.package)
	.replaceAll('{{name}}', xml(app.shortName ?? app.name))
	.replaceAll('{{start}}', xml(start))
	.replaceAll('{{port}}', String(remote ? 0 : conf.port))
	.replaceAll('{{background}}', app.background);
writeFileSync(join(out, 'AndroidManifest.xml'), manifest);

// 3. Compile, link, dex, align, sign.
// BUILD_NUMBER sets it by hand: a copy of the code with a shorter history must still count upwards.
const count = Number(process.env.BUILD_NUMBER) || Number(execFileSync('git', ['rev-list', '--count', 'HEAD'], { cwd: appDir }).toString().trim()) || 1;
// Above every version code the old per-app builds used, so the TV accepts this as an update.
const versionCode = 1000 + count;
const versionName = `${conf.version ?? '3'}.${count}`;
const noCompress = ['.mp3', '.ogg', '.opus', '.m4a', '.mp4', '.m4v', '.jpg', '.jpeg', '.png', '.webp', '.woff2', '.ttf', '.wav'].flatMap((x) => ['-0', x]);
const bt = (tool) => join(buildTools, tool);

run(bt('aapt2'), ['compile', '--dir', join(appDir, 'android/res'), '-o', join(out, 'res.zip')]);
run(bt('aapt2'), [
	'link', '-o', join(out, 'app.unsigned.apk'), '-I', androidJar,
	'--manifest', join(out, 'AndroidManifest.xml'), '--java', join(out, 'gen'), join(out, 'res.zip'),
	'-A', join(out, 'assets'), ...noCompress,
	'--min-sdk-version', '28', '--target-sdk-version', '35',
	'--version-code', String(versionCode), '--version-name', versionName
]);
const sources = listFiles(join(shell, 'src')).filter((f) => f.endsWith('.java'));
run('javac', ['--release', '11', '-classpath', androidJar, '-d', join(out, 'classes'), ...sources]);
run(bt('d8'), ['--lib', androidJar, '--min-api', '28', '--output', join(out, 'dex'), ...listFiles(join(out, 'classes')).filter((f) => f.endsWith('.class'))]);
run('zip', ['-q', join(out, 'app.unsigned.apk'), 'classes.dex'], { cwd: join(out, 'dex') });
run(bt('zipalign'), ['-f', '4', join(out, 'app.unsigned.apk'), join(out, 'app.aligned.apk')]);

const sign = signing();
const suffix = remote ? '-live' : liteBase ? '-lite' : '';
const apk = outFile ? join(out, outFile) : join(out, `${appName}${suffix}.apk`);
run(bt('apksigner'), [
	'sign', '--ks', sign.keystore, '--ks-key-alias', sign.alias,
	'--ks-pass', 'env:ANDROID_KEYSTORE_PASS', '--key-pass', 'env:ANDROID_KEY_PASS',
	'--out', apk, join(out, 'app.aligned.apk')
], { env: { ...env, ANDROID_KEYSTORE_PASS: sign.storePass, ANDROID_KEY_PASS: sign.keyPass } });
console.log(`[apk] ${apk} (${(statSync(apk).size / 1e6).toFixed(1)} MB, version ${versionName} / ${versionCode})`);

// 4. Optional Google Play Android App Bundle (.aab) via aapt2 --proto-format + bundletool + jarsigner.
if (buildAab) {
	const bundletoolJar = process.env.BUNDLETOOL_JAR ?? join(homedir(), '.local/share/bundletool/bundletool-all.jar');
	if (!existsSync(bundletoolJar)) {
		fail(`Missing bundletool jar at ${bundletoolJar}. Download from https://github.com/google/bundletool/releases`);
	}
	const protoApk = join(out, 'base.proto.apk');
	const modDir = join(out, 'aab-module');
	const modZip = join(out, 'base.zip');
	const aabPath = apk.replace(/\.apk$/i, '.aab');
	rmSync(protoApk, { force: true });
	rmSync(modDir, { recursive: true, force: true });
	rmSync(modZip, { force: true });
	rmSync(aabPath, { force: true });

	run(bt('aapt2'), [
		'link', '--proto-format', '-o', protoApk, '-I', androidJar,
		'--manifest', join(out, 'AndroidManifest.xml'), join(out, 'res.zip'),
		'-A', join(out, 'assets'), ...noCompress,
		'--min-sdk-version', '28', '--target-sdk-version', '35',
		'--version-code', String(versionCode), '--version-name', versionName
	]);

	mkdirSync(join(modDir, 'manifest'), { recursive: true });
	mkdirSync(join(modDir, 'dex'), { recursive: true });
	run('unzip', ['-q', protoApk, '-d', modDir]);
	run('mv', [join(modDir, 'AndroidManifest.xml'), join(modDir, 'manifest/AndroidManifest.xml')]);
	run('cp', [join(out, 'dex/classes.dex'), join(modDir, 'dex/classes.dex')]);
	run('zip', ['-rq', modZip, '.'], { cwd: modDir });

	run('java', ['-jar', bundletoolJar, 'build-bundle', `--modules=${modZip}`, `--output=${aabPath}`]);
	run('jarsigner', [
		'-sigalg', 'SHA256withRSA', '-digestalg', 'SHA-256',
		'-keystore', sign.keystore,
		'-storepass:env', 'ANDROID_KEYSTORE_PASS',
		'-keypass:env', 'ANDROID_KEY_PASS',
		aabPath, sign.alias
	], { env: { ...env, ANDROID_KEYSTORE_PASS: sign.storePass, ANDROID_KEY_PASS: sign.keyPass } });
	run('java', ['-jar', bundletoolJar, 'validate', `--bundle=${aabPath}`]);
	console.log(`[aab] ${aabPath} (${(statSync(aabPath).size / 1e6).toFixed(1)} MB, validated)`);
}

function signing() {
	const file = join(homedir(), '.config/family-apps/android-signing', `${appName}.env`);
	const fromFile = existsSync(file)
		? Object.fromEntries(
				readFileSync(file, 'utf8')
					.split('\n')
					.map((l) => l.trim())
					.filter((l) => l && !l.startsWith('#') && l.includes('='))
					.map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])
			)
		: {};
	const get = (k) => process.env[k] ?? fromFile[k];
	const keystore = get('ANDROID_KEYSTORE');
	const storePass = get('ANDROID_KEYSTORE_PASS');
	if (!keystore || !storePass) {
		fail(`No signing key. Set ANDROID_KEYSTORE and ANDROID_KEYSTORE_PASS, or write them to ${file}.
To make a new key (keep it outside the repo, and keep it: updates must be signed with the same key):
  keytool -genkeypair -keystore ~/.android/${appName}-tv.keystore -alias tv -keyalg RSA -keysize 2048 -validity 10000`);
	}
	return { keystore: expandHome(keystore), storePass, alias: get('ANDROID_KEY_ALIAS') ?? 'tv', keyPass: get('ANDROID_KEY_PASS') ?? storePass };
}


function listFiles(dir) {
	return readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((d) => d.isFile())
		.map((d) => join(d.parentPath ?? d.path, d.name));
}


function xml(s) {
	return s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

function fail(msg) {
	console.error(`[apk] ${msg}`);
	process.exit(1);
}
