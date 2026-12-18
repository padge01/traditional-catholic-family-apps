import { Platform, View, type ViewStyle } from 'react-native';
import { COLORS } from '@oremus/content/liturgy';
import type { Day } from '@oremus/content/schema';
import { cn } from '../lib/utils';
import { LITURGICAL_SWATCH } from '../theme';
import { Text } from './ui/text';

/**
 * Hanging silk bookmark ribbon in the day's liturgical colour with its name woven vertically
 * and a swallowtail notch at the foot — colour is never the only sign. On a phone it is a short plain `tab`, too small
 * for the name, which the page's header writes beside the feast instead.
 */
export function Ribbon({ color, tab = false, className }: { color: Day['color']; tab?: boolean; className?: string }) {
	const swatch = LITURGICAL_SWATCH[color];

	return (
		<View
			role="img"
			accessibilityLabel={`${COLORS[color]}: liturgical colour of the day`}
			className={cn(
				'absolute top-0 z-20 items-center',
				tab ? 'left-2 h-11 w-5' : 'left-[26px] h-[112px] w-[34px] pt-3',
				swatch.bordered && 'border-x border-gold',
				className
			)}
			style={[
				{ backgroundColor: swatch.bg },
				Platform.OS === 'web'
					? ({ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%)' } as unknown as ViewStyle)
					: null
			]}
		>
			{/* Inner woven silk stitch hairlines */}
			<View
				pointerEvents="none"
				className="absolute inset-y-0 left-1 right-1 border-x opacity-25"
				style={{ borderColor: swatch.ink }}
			/>

			{tab ? null : Platform.OS === 'web' ? (
				<Text
					className="font-sans text-[16px] tracking-[1.6px]"
					style={{ color: swatch.ink, writingMode: 'vertical-rl' } as any}
				>
					{COLORS[color]}
				</Text>
			) : (
				<View className="mt-7 h-[22px] w-[88px] items-center justify-center" style={{ transform: [{ rotate: '90deg' }] }}>
					<Text className="font-sans text-[15px] tracking-[1.4px]" style={{ color: swatch.ink }}>
						{COLORS[color]}
					</Text>
				</View>
			)}
		</View>
	);
}
