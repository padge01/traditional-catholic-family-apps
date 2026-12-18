// One Expo Router app. TV builds (EXPO_TV=1) keep the released TV identity, landscape lock and native plugins.
// Phone and web builds use a separate identity, so they never replace an installed TV app.
const tvBuild = require('./tv-build');

module.exports = ({ config }) => {
	if (tvBuild) {
		return { ...config, scheme: 'oremus', plugins: ['expo-router', ...config.plugins, './plugins/with-tv-bundle'] };
	}
	const baseUrl = (process.env.OREMUS_BASE_PATH || '/').replace(/\/+$/, '');
	return {
		...config,
		slug: 'oremus-preview',
		web: { ...config.web, output: process.env.NODE_ENV === 'production' ? 'static' : 'single' },
		experiments: { ...config.experiments, baseUrl },
		scheme: 'oremus-preview',
		orientation: 'default',
		userInterfaceStyle: 'automatic',
		android: {
			...config.android,
			package: 'org.traditionalcatholicfamilyapps.oremus.preview',
			blockedPermissions: config.android.blockedPermissions.filter(p => p !== 'android.permission.MODIFY_AUDIO_SETTINGS')
		},
		ios: { ...config.ios, bundleIdentifier: 'org.traditionalcatholicfamilyapps.oremus.preview' },
		plugins: [
			'expo-router', 'expo-font',
			['expo-audio', { microphonePermission: false, recordAudioAndroid: false, enableBackgroundPlayback: true }],
			['@react-native-tvos/config-tv', { androidTVRequired: false }],
			'./plugins/with-oremus-assets'
		]
	};
};
