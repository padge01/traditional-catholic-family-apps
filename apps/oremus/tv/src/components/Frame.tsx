import { useState } from 'react';
import { Image, Platform, Pressable, Text, View, type ViewStyle } from 'react-native';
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
 * Gilded double-gold picture frame on a vellum/plum mount, matching the web app's frame craft:
 * double gold rule, subtle paper offset shadow, exact aspect ratio with zero clipping.
 */
export function Frame({ uri, width, height, title, subtitle, palette, faded = false, onPress, preferred = false }: FrameProps) {
	const [focused, setFocused] = useState(false);
	const [box, setBox] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

	let imgW = 0;
	let imgH = 0;
	if (box.w > 28 && box.h > 28 && width > 0 && height > 0) {
		const maxW = box.w - 28;
		const maxH = box.h - 28;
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
			style={[
				{
					padding: 2,
					borderWidth: 1,
					borderColor: focused ? palette.focusRing : palette.gold,
					backgroundColor: palette.card,
					opacity: faded ? 0.52 : 1
				},
				Platform.OS === 'web'
					? ({
							boxShadow: focused ? `0 0 0 2px ${palette.focusRing}` : `3px 3px 0 ${palette.border}`
						} as unknown as ViewStyle)
					: null
			]}
		>
			<View style={{ padding: 7, borderWidth: 1, borderColor: palette.gold, backgroundColor: palette.card }}>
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
		<View style={{ flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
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
							{ borderRadius: 2 },
							Platform.OS === 'web' ? ({ outlineStyle: 'none', cursor: 'pointer' } as unknown as ViewStyle) : null
						]}
					>
						{frameContent}
					</Pressable>
				) : (
					frameContent
				)}
			</View>

			<View style={{ width: '100%', alignItems: 'center', paddingHorizontal: 10 }}>
				<Text numberOfLines={1} style={{ fontFamily: FONTS.heading, fontSize: 23, color: palette.ink, textAlign: 'center' }}>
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
