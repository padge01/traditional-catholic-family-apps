import { useState } from 'react';
import { Platform, Pressable, Text, View, type ViewStyle } from 'react-native';
import { FONTS, type Palette } from '../theme';

export interface SegmentOption<T extends string> {
	value: T;
	label: string;
}

/**
 * Joined segmented chooser matching the web app's Story | Gospel and Joyful | Sorrowful | Glorious controls:
 * one delicate hairline outer frame, the active choice filled in rubric ink, and a crisp focus border on the focused segment.
 */
export function SegmentedControl<T extends string>({
	options,
	value,
	onChange,
	palette,
	compact = false
}: {
	options: SegmentOption<T>[];
	value: T;
	onChange: (next: T) => void;
	palette: Palette;
	compact?: boolean;
}) {
	const [focusedKey, setFocusedKey] = useState<T | null>(null);

	return (
		<View
			style={{
				flexDirection: 'row',
				alignItems: 'center',
				borderRadius: 6,
				borderWidth: 1,
				borderColor: palette.border,
				backgroundColor: palette.card
			}}
		>
			{options.map((opt, idx) => {
				const selected = opt.value === value;
				const focused = focusedKey === opt.value;
				const first = idx === 0;
				const last = idx === options.length - 1;
				const textColor = selected ? palette.primaryInk : focused ? palette.ink : palette.muted;

				const webProps =
					Platform.OS === 'web'
						? ({
								dataSet: { tvFocusable: 'true', tvPreferred: 'false' },
								tabIndex: 0
							} as Record<string, unknown>)
						: {};

				return (
					<Pressable
						key={opt.value}
						onPress={() => onChange(opt.value)}
						focusable
						onFocus={() => setFocusedKey(opt.value)}
						onBlur={() => setFocusedKey((prev) => (prev === opt.value ? null : prev))}
						accessibilityRole="button"
						accessibilityLabel={opt.label}
						accessibilityState={{ selected }}
						{...webProps}
						style={[
							{
								flexDirection: 'row',
								alignItems: 'center',
								gap: 6,
								paddingHorizontal: compact ? 14 : 16,
								paddingVertical: compact ? 7 : 8,
								backgroundColor: selected ? palette.primary : focused ? palette.focusBg : 'transparent',
								borderLeftWidth: first ? 0 : 1,
								borderLeftColor: palette.border,
								borderTopLeftRadius: first ? 5 : 0,
								borderBottomLeftRadius: first ? 5 : 0,
								borderTopRightRadius: last ? 5 : 0,
								borderBottomRightRadius: last ? 5 : 0,
								// Crisp inner focus highlight that never clips or shifts neighbors.
								borderWidth: focused ? 2 : 0,
								borderColor: focused ? palette.focusRing : 'transparent'
							},
							Platform.OS === 'web' ? ({ outlineStyle: 'none', cursor: 'pointer' } as unknown as ViewStyle) : null
						]}
					>
						{selected && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: textColor }} />}
						<Text style={{ fontFamily: FONTS.sans, fontSize: compact ? 17 : 18, color: textColor }}>{opt.label}</Text>
					</Pressable>
				);
			})}
		</View>
	);
}
