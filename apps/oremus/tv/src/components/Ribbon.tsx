import { Text, View } from 'react-native';
import { COLORS } from '@oremus/content/liturgy';
import type { Day } from '@oremus/content/schema';
import { FONTS, LITURGICAL_SWATCH, type Palette } from '../theme';

/** Silk liturgical ribbon badge: always shows both the colour swatch and the colour's name in words. */
export function Ribbon({ color, palette }: { color: Day['color']; palette: Palette }) {
	const swatch = LITURGICAL_SWATCH[color];
	return (
		<View
			style={{
				flexDirection: 'row',
				alignItems: 'center',
				gap: 8,
				paddingHorizontal: 12,
				paddingVertical: 6,
				borderRadius: 4,
				backgroundColor: swatch.bg,
				borderWidth: 2,
				borderColor: swatch.bordered ? palette.gold : swatch.bg
			}}
			accessibilityLabel={`${COLORS[color]}: liturgical colour of the day`}
		>
			<Text style={{ fontFamily: FONTS.sans, fontSize: 15, color: swatch.ink, letterSpacing: 0.6 }}>
				{COLORS[color]}
			</Text>
		</View>
	);
}
