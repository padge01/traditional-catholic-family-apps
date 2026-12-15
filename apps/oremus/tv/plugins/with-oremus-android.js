const { withAndroidManifest, withAppBuildGradle } = require('expo/config-plugins');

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
		return mod;
	});
	return withAppBuildGradle(config, (mod) => {
		unsignedRelease(mod.modResults);
		return mod;
	});
};
