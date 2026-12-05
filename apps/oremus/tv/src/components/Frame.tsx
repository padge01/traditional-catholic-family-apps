import { useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';
import { FONTS, type Palette } from '../theme';

export interface FrameProps {
	uri: string;
	width: number;
	height: number;
	title: string;
	subtitle?: string;
	palette: Palette;
	faded?: boolean;
	onPress?: () => void;
	preferred?: boolean;
}

/**
 * Gilded double-gold picture frame sized cleanly inside its flex container without cropping or overflowing.
 * When `onPress` is provided, pressing OK opens the full-screen art view.
 */
export function Frame({ uri, width, height, title, subtitle, palette, faded = false, onPress, preferred = false }: FrameProps) {
	const [focused, setFocused] = useState(false);
	const [box, setBox] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

	// Fit the painting's true aspect ratio cleanly inside the measured box, leaving room for frame borders (20px).
	let imgW = 0;
	let imgH = 0;
	if (box.w > 24 && box.h > 24 && width > 0 && height > 0) {
		const maxW = box.w - 22;
		const maxH = box.h - 22;
		const ratio = width / height;
		if (maxW / maxH > ratio) {
			imgH = maxH;
			imgW = Math.round(maxH * ratio);
		} else {
			imgW = maxW;
			imgH = Math.round(maxW / ratio);
		}
	}

	const frameContent = (
		<View
			style={{
				padding: 3,
				borderWidth: 3,
				borderColor: focused ? palette.focusRing : palette.gold,
				backgroundColor: palette.card,
				opacity: faded ? 0.55 : 1
			}}
		>
			<View style={{ padding: 5, borderWidth: 1, borderColor: palette.gold, backgroundColor: palette.card }}>
				{imgW > 0 && imgH > 0 ? (
					<Image source={{ uri }} style={{ width: imgW, height: imgH }} resizeMode="contain" accessibilityLabel={title} />
				) : (
					<View style={{ width: 160, height: 160 }} />
				)}
			</View>
		</View>
	);

	const webProps =
		Platform.OS === 'web' && onPress
			? ({
					dataSet: { tvFocusable: 'true', tvPreferred: preferred ? 'true' : 'false' },
					tabIndex: 0
				} as Record<string, unknown>)
			: {};

	return (
		<View style={{ flex: 1, width: '100%', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
			<View
				style={{ flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', padding: 4 }}
				onLayout={(e) => {
					const { width: w, height: h } = e.nativeEvent.layout;
					if (Math.abs(w - box.w) > 2 || Math.abs(h - box.h) > 2) setBox({ w, h });
				}}
			>
				{onPress ? (
					<Pressable
						onPress={onPress}
						focusable
						hasTVPreferredFocus={preferred}
						onFocus={() => setFocused(true)}
						onBlur={() => setFocused(false)}
						accessibilityRole="button"
						accessibilityLabel={`${title}: open full screen`}
						{...webProps}
						style={[
							{ borderRadius: 4, transform: [{ scale: focused ? 1.02 : 1 }] },
							Platform.OS === 'web' ? ({ outlineStyle: 'none', cursor: 'pointer' } as any) : null
						]}
					>
						{frameContent}
					</Pressable>
				) : (
					frameContent
				)}
			</View>

			<View style={{ width: '100%', alignItems: 'center', paddingHorizontal: 8 }}>
				<Text numberOfLines={1} style={{ fontFamily: FONTS.heading, fontSize: 22, color: palette.ink, textAlign: 'center' }}>
					{title}
				</Text>
				{subtitle ? (
					<Text numberOfLines={1} style={{ fontFamily: FONTS.sans, fontSize: 15, color: palette.muted, textAlign: 'center' }}>
						{subtitle}
					</Text>
				) : null}
			</View>
		</View>
	);
}
