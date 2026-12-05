import type { ReactNode } from 'react';
import { ImageBackground, Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Palette } from '../theme';

const grain = require('../../assets/grain.png');

/** The page's paper: vellum or evening plum-black with Oremus's subtle repeating grain. */
export function PaperBackground({ palette, style, children }: { palette: Palette; style?: StyleProp<ViewStyle>; children: ReactNode }) {
	if (Platform.OS === 'web') {
		return (
			<ImageBackground
				source={grain}
				resizeMode="repeat"
				imageStyle={{ opacity: 0.9 }}
				style={[{ flex: 1, backgroundColor: palette.bg }, style]}
			>
				{children}
			</ImageBackground>
		);
	}
	return (
		<ImageBackground source={grain} resizeMode="repeat" style={[{ flex: 1, backgroundColor: palette.bg }, style]}>
			{children}
		</ImageBackground>
	);
}

/** Oremus's double-gold missal rule (two crisp 1px gold hairlines separated by a 2px gap). */
export function GoldRule({ palette }: { palette: Palette }) {
	return (
		<View style={{ width: '100%', height: 4, justifyContent: 'space-between' }}>
			<View style={{ height: 1, backgroundColor: palette.gold }} />
			<View style={{ height: 1, backgroundColor: palette.gold }} />
		</View>
	);
}
