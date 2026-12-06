/**
 * Expo config plugin that attaches Oremus's staged `.native-assets/` folder (`oremus/content`, `oremus/media`,
 * `oremus/initials`, and optional local `oremus/audio`) to Android APK assets and Apple TV bundle resources.
 */
const { withAppBuildGradle, withXcodeProject } = require('expo/config-plugins');

const ANDROID_MARKER = '// @oremus-bundled-assets';

function withOremusAndroidAssets(config) {
	return withAppBuildGradle(config, (mod) => {
		if (mod.modResults.language !== 'groovy') {
			throw new Error(`with-oremus-assets expects Groovy android/app/build.gradle, got ${mod.modResults.language}`);
		}
		if (mod.modResults.contents.includes(ANDROID_MARKER)) return mod;

		const block = `
${ANDROID_MARKER}
android {
    sourceSets {
        main {
            assets.srcDirs += ['../../.native-assets']
        }
    }
    androidResources {
        noCompress += ['mp3', 'm4a']
    }
}
`;
		mod.modResults.contents = `${mod.modResults.contents.trimEnd()}\n${block}`;
		return mod;
	});
}

function withOremusAppleAssets(config) {
	return withXcodeProject(config, (mod) => {
		const project = mod.modResults;
		const groupKey = project.findPBXGroupKey({ name: 'Resources' }) || project.getFirstProject().firstProject.mainGroup;
		const refPath = '../.native-assets/oremus';
		if (!project.hasFile(refPath)) {
			project.addResourceFile(refPath, { lastKnownFileType: 'folder' }, groupKey);
		}
		return mod;
	});
}

module.exports = function withOremusAssets(config) {
	config = withOremusAndroidAssets(config);
	config = withOremusAppleAssets(config);
	return config;
};
