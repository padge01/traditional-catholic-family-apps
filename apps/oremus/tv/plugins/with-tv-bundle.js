const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

/**
 * Xcode bundles the JavaScript in its own build phase, which never sees the shell's EXPO_TV. Write it into
 * `.xcode.env`, which that phase reads, so an Apple TV archive bundles the TV screens (`.tv.tsx`) like Android does.
 */
module.exports = function withTVBundle(config) {
	return withDangerousMod(config, ['ios', async (mod) => {
		const file = path.join(mod.modRequest.platformProjectRoot, '.xcode.env');
		const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
		if (!/^export EXPO_TV=1$/m.test(text)) {
			fs.writeFileSync(file, `${text.replace(/\n*$/, '\n')}\n# Bundle the TV screens (.tv.tsx).\nexport EXPO_TV=1\n`);
		}
		return mod;
	}]);
};
