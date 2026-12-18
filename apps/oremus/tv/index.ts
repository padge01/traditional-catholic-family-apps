import { LogBox } from 'react-native';

// NativeWind's css-interop registers every React Native component, ImageBackground among them, which React Native
// now warns about in debug builds. Oremus never uses ImageBackground; the warning would only cover the screen.
LogBox.ignoreLogs(['ImageBackground is deprecated']);

require('expo-router/entry');
