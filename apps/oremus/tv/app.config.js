// The existing TV releases retain their identifiers, landscape lock and native plugins.
// The universal preview can be built alongside them without replacing an installed TV app.
module.exports = ({ config }) => {
	if (process.env.EXPO_PUBLIC_UNIVERSAL !== '1') return config;
	return {
		...config,
		slug: 'oremus-preview',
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
