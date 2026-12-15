const { mkdirSync, rmSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { withAndroidManifest, withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

const SECURITY = 'oremus_home_network';

/** The home server's name when a home build reaches it over plain HTTP on the home network; otherwise null. */
function cleartextHost() {
	if (process.env.OREMUS_ANDROID_TARGET !== 'home') return null;
	const url = new URL(process.env.OREMUS_HOME_MEDIA_URL);
	return url.protocol === 'http:' && /^[a-z0-9.-]+$/.test(url.hostname) ? url.hostname : null;
}

/** Plain HTTP for the home server alone; every other address, and every other build, keeps Android's HTTPS-only rule. */
function configureHomeNetwork(manifest, host) {
	const application = manifest.application[0];
	if (host) application.$['android:networkSecurityConfig'] = `@xml/${SECURITY}`;
	else if (application.$['android:networkSecurityConfig'] === `@xml/${SECURITY}`) delete application.$['android:networkSecurityConfig'];
}

function configureTVFeatures(manifest, target) {
	const required = {
		'android.hardware.touchscreen': false,
		'android.hardware.faketouch': false,
		'android.software.leanback': target !== 'fire',
		'amazon.hardware.fire_tv': target === 'fire'
	};
	const features = (manifest['uses-feature'] ?? []).filter((feature) => !Object.hasOwn(required, feature.$['android:name']));
	for (const [name, value] of Object.entries(required)) {
		if (name === 'amazon.hardware.fire_tv' && !value) continue;
		features.push({ $: { 'android:name': name, 'android:required': String(value) } });
	}
	manifest['uses-feature'] = features;
}

function unsignedRelease(gradle) {
	const release = /(^[ \t]*release\s*\{[^{}]*?\n[ \t]*)signingConfig(?: signingConfigs\.debug| = null)[ \t]*$/gm;
	if (gradle.language !== 'groovy' || gradle.contents.match(release)?.length !== 1) {
		throw new Error('Unrecognized Android release signing configuration. Review the Expo template before building.');
	}
	gradle.contents = gradle.contents.replace(release, '$1signingConfig = null');
}

module.exports = function withOremusAndroid(config) {
	config = withAndroidManifest(config, (mod) => {
		configureTVFeatures(mod.modResults.manifest, process.env.OREMUS_ANDROID_TARGET);
		configureHomeNetwork(mod.modResults.manifest, cleartextHost());
		return mod;
	});
	config = withDangerousMod(config, ['android', (mod) => {
		const file = join(mod.modRequest.platformProjectRoot, `app/src/main/res/xml/${SECURITY}.xml`);
		const host = cleartextHost();
		if (host) {
			mkdirSync(join(file, '..'), { recursive: true });
			writeFileSync(file, `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <domain-config cleartextTrafficPermitted="true">
        <domain includeSubdomains="false">${host}</domain>
    </domain-config>
</network-security-config>
`);
		} else rmSync(file, { force: true });
		return mod;
	}]);
	return withAppBuildGradle(config, (mod) => {
		unsignedRelease(mod.modResults);
		return mod;
	});
};
