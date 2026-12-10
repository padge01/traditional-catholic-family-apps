import { registerRootComponent } from 'expo';
import { LogBox } from 'react-native';
import App from './src/App';

// NativeWind's css-interop registers every React Native component, ImageBackground among them, which React Native
// now warns about in debug builds. Oremus never uses ImageBackground; the warning would only cover the screen.
LogBox.ignoreLogs(['ImageBackground is deprecated']);

registerRootComponent(App);
