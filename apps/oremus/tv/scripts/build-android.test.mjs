import { resolve } from 'node:path';
import { AndroidConfig, withPlugins } from 'expo/config-plugins';
import { afterEach, expect, it, vi } from 'vitest';
import app from '../app.json' with { type: 'json' };
import { buildPlan, verifyArchive, verifyManifest } from './build-android.mjs';

const settings = {
	OREMUS_CONTENT_URL: 'https://media.oremus-fixture.org/0123456789abcdef',
	OREMUS_ANDROID_KEYSTORE: '/fixture/keystore',
	OREMUS_ANDROID_STORE_PASSWORD: 'fixture',
	OREMUS_ANDROID_KEY_ALIAS: 'fixture',
	OREMUS_ANDROID_KEY_PASSWORD: 'fixture'
};

afterEach(() => vi.unstubAllEnvs());

it('requires an explicit target and never falls back to an unsigned build', () => {
	for (const args of [[], ['android'], ['play', '--debug'], ['fire', '--unsigned', '--signed']]) {
		expect(() => buildPlan(args, settings)).toThrow('Usage');
	}
	for (const name of Object.keys(settings)) {
		expect(() => buildPlan(['play'], { ...settings, [name]: ' ' })).toThrow(name);
	}
	expect(() => buildPlan(['fire'], { ...settings, OREMUS_CONTENT_URL: 'http://example.invalid' })).toThrow('HTTPS');
	const placeholder = { ...settings, OREMUS_CONTENT_URL: 'https://media.example.invalid/0123456789abcdef' };
	expect(() => buildPlan(['fire'], placeholder)).toThrow('placeholder');
	expect(buildPlan(['fire', '--unsigned'], placeholder).unsigned).toBe(true);
});

it.each([['play', 'bundleRelease', 'aab'], ['fire', 'assembleRelease', 'apk']])('separates unsigned and signed %s outputs', (target, task, extension) => {
	const local = buildPlan([target, '--unsigned'], {});
	const store = buildPlan([target], settings);
	expect(local.task).toBe(`:app:${task}`);
	expect(local.output).toContain(`/unsigned/oremus-${target}-unsigned.${extension}`);
	expect(store.output).toContain(`/store/oremus-${target}.${extension}`);
	expect(buildPlan([target, '--unsigned'], settings)).toEqual(local);
	const prefix = target === 'play' ? 'base/' : '';
	const entries = ['assets/index.android.bundle', 'assets/oremus/chant.json', ...local.architectures.split(',').map(abi => `lib/${abi}/libreactnative.so`)]
		.map(name => prefix + name);
	expect(() => verifyArchive(local, entries, ['chant.json'])).not.toThrow();
	expect(() => verifyArchive(local, [...entries, 'META-INF/DEBUG.RSA'], ['chant.json'])).toThrow('signed');
	expect(() => verifyArchive(local, [...entries, `${prefix}assets/oremus/audio/local.mp3`], ['chant.json'])).toThrow('Unexpected packaged asset');
	expect(() => verifyArchive(local, entries, ['chant.json', 'delivery.json'])).toThrow('Missing packaged asset');
});

function runMod(modName, modResults) {
	const config = withPlugins({ ...app.expo, _internal: { projectRoot: resolve(import.meta.dirname, '..') } }, app.expo.plugins);
	const mods = AndroidConfig.Permissions.withInternalBlockedPermissions(config).mods.android;
	return mods[modName]({ modResults, modRequest: { platform: 'android', modName } });
}

it('removes debug signing from release only, is repeatable and rejects unknown Gradle templates', async () => {
	const gradle = { language: 'groovy', contents: `buildTypes {
    debug {
        signingConfig signingConfigs.debug
    }
    release {
        signingConfig signingConfigs.debug
    }
}` };
	const first = await runMod('appBuildGradle', gradle);
	const contents = first.modResults.contents;
	expect(contents).toMatch(/debug \{\s*signingConfig signingConfigs.debug/);
	expect(contents).toMatch(/release \{\s*signingConfig = null/);
	expect((await runMod('appBuildGradle', first.modResults)).modResults.contents).toBe(contents);
	await expect(runMod('appBuildGradle', { language: 'groovy', contents: 'release {}' })).rejects.toThrow('Unrecognized');
});

it('retains the TV launcher and updates required features on repeat prebuilds across stores', async () => {
	const named = name => ({ $: { 'android:name': name } });
	const main = named('.MainActivity');
	main.$['android:exported'] = 'true';
	main['intent-filter'] = [{ action: [named('android.intent.action.MAIN')], category: [named('android.intent.category.LAUNCHER')] }];
	const manifest = {
		$: { package: app.expo.android.package, 'android:versionCode': String(app.expo.android.versionCode) },
		application: [{ ...named('.MainApplication'), activity: [main] }],
		'uses-permission': [named('android.permission.INTERNET'), named('android.permission.SYSTEM_ALERT_WINDOW')]
	};
	for (const target of ['play', 'fire', 'play']) {
		vi.stubEnv('OREMUS_ANDROID_TARGET', target);
		await runMod('manifest', { manifest });
		const merged = structuredClone(manifest);
		merged.application[0].activity[0].$['android:name'] = `${manifest.$.package}.MainActivity`;
		merged['uses-permission'] = merged['uses-permission'].filter(permission => permission.$['tools:node'] !== 'remove');
		expect(merged['uses-permission']).toEqual([named('android.permission.INTERNET')]);
		expect(() => verifyManifest(merged, target)).not.toThrow();
		expect(() => verifyManifest(merged, target === 'fire' ? 'play' : 'fire')).toThrow('TV features');
		merged['uses-permission'].push(named('android.permission.RECORD_AUDIO'));
		expect(() => verifyManifest(merged, target)).toThrow('RECORD_AUDIO');
	}
});
