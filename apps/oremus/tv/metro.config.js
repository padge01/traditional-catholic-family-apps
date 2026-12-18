const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../../..');

const config = getDefaultConfig(projectRoot);
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
	path.resolve(projectRoot, 'node_modules'),
	path.resolve(workspaceRoot, 'node_modules')
];
config.resolver.unstable_enablePackageExports = true;
config.resolver.unstable_enableSymlinks = true;
// TV builds (EXPO_TV=1) take a screen's `.tv.tsx` file before its phone and web one.
if (process.env.EXPO_TV === '1') {
	const exts = config.resolver.sourceExts;
	config.resolver.sourceExts = [...exts.map((ext) => `tv.${ext}`), ...exts];
}

module.exports = withNativeWind(config, { input: './global.css' });
