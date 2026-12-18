// One reading of EXPO_TV for app.config.js and metro.config.js, matching @react-native-tvos/config-tv (1 or true).
module.exports = /^(1|true)$/i.test(process.env.EXPO_TV ?? '');
