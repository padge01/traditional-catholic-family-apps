import { useState, type ReactNode } from 'react';
import { Platform, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { FONTS, type Palette } from '../theme';

export type TVButtonVariant = 'primary' | 'outline' | 'ghost' | 'tab';

export interface TVButtonProps {
	label?: string;
	children?: ReactNode;
	onPress: () => void;
	palette: Palette;
	variant?: TVButtonVariant;
	selected?: boolean;
	disabled?: boolean;
	preferred?: boolean;
	accessibilityLabel?: string;
	style?: StyleProp<ViewStyle>;
	compact?: boolean;
}

/**
 * Remote-first TV button with an unmistakable high-contrast focus ring (never colour alone)
 * and zero layout shift when focused.
 */
export function TVButton({
	label,
	children,
	onPress,
	palette,
	variant = 'outline',
	selected = false,
	disabled = false,
	preferred = false,
	accessibilityLabel,
	style,
	compact = false
}: TVButtonProps) {
	const [focused, setFocused] = useState(false);

	const isFilled = variant === 'primary' || (variant === 'tab' && selected);
	const bg = isFilled
		? palette.primary
		: focused
			? palette.focusBg
			: variant === 'ghost'
				? 'transparent'
				: palette.card;

	const borderColor = focused
		? palette.focusRing
		: isFilled
			? palette.primary
			: variant === 'ghost'
				? 'transparent'
				: palette.border;

	const textColor = isFilled ? palette.primaryInk : focused ? palette.ink : variant === 'tab' ? palette.muted : palette.ink;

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
			accessibilityState={{ disabled, selected }}
			{...webProps}
			style={[
				{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'center',
					gap: 8,
					paddingHorizontal: compact ? 14 : 18,
					paddingVertical: compact ? 8 : 11,
					borderRadius: 6,
					backgroundColor: bg,
					borderWidth: 3,
					borderColor,
					opacity: disabled ? 0.38 : 1,
					transform: [{ scale: focused && !disabled ? 1.03 : 1 }]
				},
				Platform.OS === 'web' ? ({ outlineStyle: 'none', cursor: disabled ? 'default' : 'pointer' } as unknown as ViewStyle) : null,
				style
			]}
		>
			{children ?? (
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
					{selected && variant === 'tab' && (
						<View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: textColor }} />
					)}
					<Text numberOfLines={1} style={{ fontFamily: FONTS.sans, fontSize: compact ? 17 : 19, color: textColor }}>
						{label}
					</Text>
				</View>
			)}
		</Pressable>
	);
}
