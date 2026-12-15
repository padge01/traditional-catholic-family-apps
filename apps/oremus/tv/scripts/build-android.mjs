import { execFileSync, spawnSync } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, renameSync, rmSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { AndroidConfig } from 'expo/config-plugins';
import app from '../app.json' with { type: 'json' };
import { validateOrigin } from './delivery.mjs';

const root = resolve(import.meta.dirname, '..');
const android = join(root, 'android');
const java = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin') : '';
const signingVariables = ['OREMUS_ANDROID_KEYSTORE', 'OREMUS_ANDROID_STORE_PASSWORD', 'OREMUS_ANDROID_KEY_ALIAS', 'OREMUS_ANDROID_KEY_PASSWORD'];

export function buildPlan(args, env) {
	const [target, option] = args;
	if (!['play', 'fire'].includes(target) || args.length > 2 || (option !== undefined && option !== '--unsigned')) {
		throw new Error('Usage: node scripts/build-android.mjs <play|fire> [--unsigned]');
	}
	const unsigned = option === '--unsigned';
	if (!unsigned) {
		const missing = ['OREMUS_CONTENT_URL', ...signingVariables].filter((name) => !env[name]?.trim());
		if (missing.length) throw new Error(`Missing store build settings: ${missing.join(', ')}`);
	}
	if (env.OREMUS_CONTENT_URL) validateOrigin(env.OREMUS_CONTENT_URL);
	if (!unsigned && /\.(invalid|test|example)$|(^|\.)example\.(org|net|com)$/.test(new URL(env.OREMUS_CONTENT_URL).hostname)) {
		throw new Error('Refusing to sign with a placeholder content host.');
	}
	const fire = target === 'fire';
	const file = `oremus-${target}${unsigned ? '-unsigned' : ''}.${fire ? 'apk' : 'aab'}`;
	return {
		target, unsigned,
		task: fire ? ':app:assembleRelease' : ':app:bundleRelease',
		architectures: fire ? 'armeabi-v7a,arm64-v8a' : 'armeabi-v7a,arm64-v8a,x86,x86_64',
		archive: join(android, 'app/build/outputs', fire ? 'apk/release/app-release-unsigned.apk' : 'bundle/release/app-release.aab'),
		output: join(root, 'dist/android', unsigned ? 'unsigned' : 'store', file)
	};
}

function run(command, args, options = {}) {
	return execFileSync(command, args, { cwd: root, stdio: ['ignore', 'inherit', 'inherit'], ...options });
}

function capture(command, args) {
	return run(command, args, { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
}

function signingKey(env) {
	const alias = env.OREMUS_ANDROID_KEY_ALIAS;
	if (!isAbsolute(env.OREMUS_ANDROID_KEYSTORE)) throw new Error('Use an absolute OREMUS_ANDROID_KEYSTORE path.');
	const path = realpathSync(env.OREMUS_ANDROID_KEYSTORE);
	if (!relative(resolve(root, '../../..'), path).startsWith(`..${sep}`) || !statSync(path).isFile()) {
		throw new Error('Use a keystore file outside the repository.');
	}
	if (/^debug\.keystore$/i.test(basename(path)) || /^androiddebugkey$/i.test(alias)) throw new Error('Refusing Android debug key.');
	const store = ['-keystore', path, '-storepass:env', 'OREMUS_ANDROID_STORE_PASSWORD'];
	const certificate = new X509Certificate(capture(join(java, 'keytool'), ['-exportcert', '-rfc', ...store, '-alias', alias]));
	if (/CN=Android Debug/i.test(certificate.subject)) throw new Error('Refusing Android debug certificate.');
	if (Date.now() < certificate.validFromDate || Date.now() >= certificate.validToDate) throw new Error('Signing certificate is not current.');
	return { path, alias, store, certificate };
}

export function verifyManifest(manifest, target) {
	const config = app.expo.android;
	if (manifest.$.package !== config.package || manifest.$['android:versionCode'] !== String(config.versionCode)) {
		throw new Error('Unexpected Android package or version code.');
	}
	for (const permission of manifest['uses-permission'] ?? []) {
		const name = permission.$['android:name'];
		if (config.blockedPermissions.includes(name)) throw new Error(`Unexpected Android permission: ${name}`);
	}
	const features = new Map(manifest['uses-feature']?.map(({ $ }) => [$['android:name'], $['android:required']]));
	if (features.get('android.hardware.touchscreen') !== 'false' || features.get('android.hardware.faketouch') !== 'false' ||
		features.get('android.software.leanback') !== String(target === 'play') ||
		features.get('amazon.hardware.fire_tv') !== (target === 'fire' ? 'true' : undefined)) {
		throw new Error(`Unexpected TV features for ${target}.`);
	}
	const application = manifest.application[0];
	const main = application.activity.find(({ $ }) => $['android:name'] === `${config.package}.MainActivity`);
	const launcher = main?.['intent-filter']?.find((filter) => filter.action?.some(({ $ }) => $['android:name'] === 'android.intent.action.MAIN'));
	if (!application.$['android:banner'] || !application.$['android:icon'] || main?.$['android:exported'] !== 'true' ||
		!launcher?.category?.some(({ $ }) => $['android:name'] === 'android.intent.category.LEANBACK_LAUNCHER')) {
		throw new Error('Missing TV launcher, icon or banner.');
	}
}

export function verifyArchive(plan, entries, staged) {
	const prefix = plan.target === 'fire' ? '' : 'base/';
	const files = new Set(entries);
	if (entries.some((entry) => /^META-INF\/[^/]+\.(SF|RSA|DSA|EC)$/i.test(entry))) throw new Error('Gradle output is already signed.');
	if (!files.has(`${prefix}assets/index.android.bundle`)) throw new Error('Missing release JavaScript bundle.');
	for (const abi of plan.architectures.split(',')) {
		if (!files.has(`${prefix}lib/${abi}/libreactnative.so`)) throw new Error(`Missing native libraries for ${abi}.`);
	}
	const expected = new Set(staged.map((name) => `${prefix}assets/oremus/${name}`));
	for (const entry of entries) {
		if (entry.startsWith(`${prefix}assets/oremus/`) && !entry.endsWith('/') && !expected.delete(entry)) {
			throw new Error(`Unexpected packaged asset: ${entry}`);
		}
	}
	if (expected.size) throw new Error(`Missing packaged asset: ${expected.values().next().value}`);
}

function verifyUnsignedApk(archive, tools) {
	run(join(tools, 'zipalign'), ['-c', '-P', '16', '4', archive]);
	const result = spawnSync(join(tools, 'apksigner'), ['verify', archive], { encoding: 'utf8' });
	if (result.error) throw result.error;
	if (result.status !== 1 || !result.stderr.includes('Missing META-INF/MANIFEST.MF')) {
		throw new Error('Expected an unsigned Gradle APK. Check the release signing configuration.');
	}
}

function sign(plan, key, destination, tools) {
	if (plan.target === 'play') {
		const signer = join(java, 'jarsigner');
		run(signer, [...key.store, '-keypass:env', 'OREMUS_ANDROID_KEY_PASSWORD', '-signedjar', destination, plan.archive, key.alias]);
		run(signer, ['-verify', '-strict', ...key.store, destination, key.alias]);
	} else {
		const signer = join(tools, 'apksigner');
		run(signer, ['sign', '--ks', key.path, '--ks-key-alias', key.alias, '--ks-pass', 'env:OREMUS_ANDROID_STORE_PASSWORD',
			'--key-pass', 'env:OREMUS_ANDROID_KEY_PASSWORD', '--out', destination, plan.archive]);
		const result = capture(signer, ['verify', '--print-certs', destination]);
		const digest = key.certificate.fingerprint256.replaceAll(':', '').toLowerCase();
		if (!result.includes(`certificate SHA-256 digest: ${digest}`)) throw new Error('Unexpected APK signer.');
	}
	console.log(`Verified signing certificate SHA-256: ${key.certificate.fingerprint256}`);
}

async function build() {
	const plan = buildPlan(process.argv.slice(2), process.env);
	const key = plan.unsigned ? null : signingKey(process.env);
	const env = { ...process.env, OREMUS_ANDROID_TARGET: plan.target, EXPO_TV: '1', EXPO_NO_DOTENV: '1', NODE_ENV: 'production' };
	const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT;
	if (!sdk) throw new Error('Set ANDROID_HOME to the Android SDK directory.');
	const tools = join(sdk, 'build-tools/37.0.0');
	run(process.execPath, ['scripts/stage-native-assets.mjs', '--public']);
	for (const name of signingVariables) delete env[name];
	const expo = createRequire(import.meta.url).resolve('expo/bin/cli');
	run(process.execPath, [expo, 'prebuild', '--platform', 'android', '--no-install', '--skip-dependency-update', 'react,react-native'], { env });
	run('./gradlew', [plan.task, `-PreactNativeArchitectures=${plan.architectures}`], { cwd: android, env });
	const merged = join(android, 'app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml');
	const { manifest } = await AndroidConfig.Manifest.readAndroidManifestAsync(merged);
	verifyManifest(manifest, plan.target);
	const stage = join(root, '.native-assets/oremus');
	const staged = readdirSync(stage, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
		.map((entry) => relative(stage, join(entry.parentPath, entry.name)));
	verifyArchive(plan, capture('unzip', ['-Z1', plan.archive]).trim().split('\n'), staged);
	if (env.OREMUS_CONTENT_URL) {
		const delivery = plan.target === 'play' ? 'base/assets/oremus/delivery.json' : 'assets/oremus/delivery.json';
		if (JSON.parse(capture('unzip', ['-p', plan.archive, delivery])).base !== env.OREMUS_CONTENT_URL) {
			throw new Error('Packaged streaming URL does not match OREMUS_CONTENT_URL.');
		}
	}
	if (plan.target === 'fire') verifyUnsignedApk(plan.archive, tools);
	const directory = dirname(plan.output);
	mkdirSync(directory, { recursive: true });
	const temporary = mkdtempSync(join(directory, '.building-'));
	try {
		const destination = join(temporary, basename(plan.output));
		if (key) sign(plan, key, destination, tools);
		else copyFileSync(plan.archive, destination);
		renameSync(destination, plan.output);
		console.log(`${key ? 'Signed store build' : 'UNSIGNED local candidate only'}: ${plan.output}`);
	} finally {
		rmSync(temporary, { recursive: true, force: true });
	}
}

if (import.meta.main) await build();
