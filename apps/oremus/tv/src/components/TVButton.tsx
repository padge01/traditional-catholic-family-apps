import { useState, type ReactNode } from 'react';
import { Platform, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { FONTS, type Palette } from '../theme';

export type TVButtonVariant = 'primary' | 'outline' | 'ghost';

export interface TVButtonProps {
	label?: string;
	children?: ReactNode;
	onPress: () => void;
	palette: Palette;
	variant?: TVButtonVariant;
	disabled?: boolean;
	preferred?: boolean;
	accessibilityLabel?: string;
	style?: StyleProp<ViewStyle>;
	compact?: boolean;
}

/**
 * Calm missal TV button:
 * - Unfocused `ghost` buttons wear no box at all (quiet typography & icons like a printed book).
 * - Unfocused `outline` buttons wear only a delicate 1px hairline.
 * - Focused buttons always show a crisp 2px high-contrast focus frame with subtle surface lift (never colour alone, zero layout shift).
 */
export function TVButton({
	label,
	children,
	onPress,
	palette,
	variant = 'ghost',
	disabled = false,
	preferred = false,
	accessibilityLabel,
	style,
	compact = false
}: TVButtonProps) {
	const [focused, setFocused] = useState(false);

	const isPrimary = variant === 'primary';
	const bg = isPrimary
		? palette.primary
		: focused
			? palette.focusBg
			: 'transparent';

	const innerBorderColor = isPrimary
		? palette.primary
		: variant === 'outline'
			? palette.border
			: 'transparent';

	const textColor = isPrimary ? palette.primaryInk : focused ? palette.ink : palette.ink;

	const webProps =
		Platform.OS === 'web'
			? ({
					dataSet: {
						tvFocusable: disabled ? 'false' : 'true',
						tvPreferred: preferred ? 'true' : 'false'
					},
					tabIndex: disabled ? -1 : 0
				} as Record<string, unknown>)
			: {};

	return (
		<Pressable
			onPress={disabled ? undefined : onPress}
			disabled={disabled}
			focusable={!disabled}
			hasTVPreferredFocus={preferred && !disabled}
			onFocus={() => setFocused(true)}
			onBlur={() => setFocused(false)}
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel ?? label}
			accessibilityState={{ disabled }}
			{...webProps}
			style={[
				{
					// Outer 2px halo reserved permanently so focusing never shifts layout by even 1px.
					padding: 2,
					borderRadius: 7,
					borderWidth: 2,
					borderColor: focused && !disabled ? palette.focusRing : 'transparent',
					opacity: disabled ? 0.35 : 1
				},
				Platform.OS === 'web' ? ({ outlineStyle: 'none', cursor: disabled ? 'default' : 'pointer' } as unknown as ViewStyle) : null
			]}
		>
			<View
				style={[
					{
						flexDirection: 'row',
						alignItems: 'center',
						justifyContent: 'center',
						gap: 8,
						paddingHorizontal: compact ? 12 : 16,
						paddingVertical: compact ? 6 : 9,
						borderRadius: 4,
						backgroundColor: bg,
						borderWidth: 1,
						borderColor: focused && !disabled ? 'transparent' : innerBorderColor
					},
					style
				]}
			>
				{children ?? (
					<Text numberOfLines={1} style={{ fontFamily: FONTS.sans, fontSize: compact ? 17 : 19, color: textColor }}>
						{label}
					</Text>
				)}
			</View>
		</Pressable>
	);
}
