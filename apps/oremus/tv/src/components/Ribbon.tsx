import { Platform, Text, View, type ViewStyle } from 'react-native';
import { COLORS } from '@oremus/content/liturgy';
import type { Day } from '@oremus/content/schema';
import { FONTS, LITURGICAL_SWATCH, type Palette } from '../theme';

/**
 * Hanging silk bookmark ribbon in the day's liturgical colour with its name woven vertically
 * and a swallowtail notch at the foot — colour is never the only sign.
 */
export function Ribbon({ color, palette }: { color: Day['color']; palette: Palette }) {
	const swatch = LITURGICAL_SWATCH[color];
	const edgeColor = swatch.bordered ? palette.gold : 'transparent';

	return (
		<View
			accessibilityLabel={`${COLORS[color]}: liturgical colour of the day`}
			style={[
				{
					position: 'absolute',
					top: 0,
					left: 26,
					zIndex: 20,
					width: 34,
					height: 112,
					backgroundColor: swatch.bg,
					alignItems: 'center',
					paddingTop: 12,
					borderLeftWidth: swatch.bordered ? 1 : 0,
					borderRightWidth: swatch.bordered ? 1 : 0,
					borderColor: edgeColor
				},
				Platform.OS === 'web'
					? ({
							clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%)'
						} as unknown as ViewStyle)
					: null
			]}
		>
			{/* Inner woven silk stitch hairlines */}
			<View
				pointerEvents="none"
				style={{
					position: 'absolute',
					top: 0,
					bottom: 0,
					left: 4,
					right: 4,
					borderLeftWidth: 1,
					borderRightWidth: 1,
					borderColor: swatch.ink,
					opacity: 0.25
				}}
			/>

			{Platform.OS === 'web' ? (
				<Text
					style={
						{
							fontFamily: FONTS.sans,
							fontSize: 16,
							letterSpacing: 1.6,
							color: swatch.ink,
							writingMode: 'vertical-rl'
						} as any
					}
				>
					{COLORS[color]}
				</Text>
			) : (
				<View style={{ width: 88, height: 22, marginTop: 28, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '90deg' }] }}>
					<Text style={{ fontFamily: FONTS.sans, fontSize: 15, letterSpacing: 1.4, color: swatch.ink }}>{COLORS[color]}</Text>
				</View>
			)}
		</View>
	);
}
