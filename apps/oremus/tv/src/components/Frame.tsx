import { useState } from 'react';
import { Image, View } from 'react-native';
import { DefaultFocus, SpatialNavigationFocusableView } from 'react-tv-space-navigation';
import { pictureUpgrade } from '../lib/bundled-assets';
import { cn } from '../lib/utils';
import { Text } from './ui/text';

export interface FrameProps {
	uri: string;
	width: number;
	height: number;
	title: string;
	subtitle?: string;
	faded?: boolean;
	onPress?: () => void;
	defaultFocus?: boolean;
}

/** A picture in its gilded double frame. The frame adds FRAME_EDGE to the picture's width and to its height. */
export const FRAME_EDGE = 22;
export function GildedPicture({ uri, width, height, title, faded }: Pick<FrameProps, 'uri' | 'width' | 'height' | 'title' | 'faded'>) {
	const full = pictureUpgrade(uri);
	return (
		<View className={cn('border border-gold bg-card p-[2px]', faded && 'opacity-55')}>
			<View className="border border-gold bg-card p-[7px]">
				{width > 0 && height > 0 ? (
					<View key={uri} style={{ width, height }}>
						<Image source={{ uri }} style={{ width, height }} resizeMode="contain" accessibilityLabel={title} />
						{full && <Image accessible={false} source={{ uri: full }} style={{ position: 'absolute', width, height }} resizeMode="contain" />}
					</View>
				) : (
					<View className="h-40 w-40" />
				)}
			</View>
		</View>
	);
}

/** The largest size a picture takes inside a room without being cut or stretched. */
export function fit(width: number, height: number, room: { w: number; h: number }) {
	const ratio = width / height;
	if (room.w <= 0 || room.h <= 0) return { width: 0, height: 0 };
	return room.w / room.h > ratio ? { width: Math.round(room.h * ratio), height: room.h } : { width: room.w, height: Math.round(room.w / ratio) };
}

/**
 * Gilded double-gold picture frame on a vellum/plum mount, sized precisely to its box with zero clipping.
 * Uses `SpatialNavigationFocusableView` when pressable (full-screen art view), with no nested button elements.
 */
export function Frame({ uri, width, height, title, subtitle, faded = false, onPress, defaultFocus = false }: FrameProps) {
	const [box, setBox] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
	const image = fit(width, height, { w: box.w - 38, h: box.h - 38 });

	const renderFrame = (isFocused: boolean) => (
		<View className={cn('rounded-[6px] border-[4px] p-[4px]', isFocused ? 'border-ring bg-focus-bg' : 'border-transparent')}>
			<GildedPicture uri={uri} {...image} title={title} faded={faded} />
		</View>
	);

	const interactiveFrame = onPress ? (
		<SpatialNavigationFocusableView
			onSelect={onPress}
			viewProps={{ accessibilityLabel: `${title}: open full screen` }}
		>
			{({ isFocused }) => renderFrame(isFocused)}
		</SpatialNavigationFocusableView>
	) : (
		renderFrame(false)
	);

	return (
		<View className="flex-1 w-full items-center justify-center gap-2.5">
			<View
				className="flex-1 w-full items-center justify-center p-1"
				onLayout={(e) => {
					const { width: w, height: h } = e.nativeEvent.layout;
					if (Math.abs(w - box.w) > 2 || Math.abs(h - box.h) > 2) setBox({ w, h });
				}}
			>
				{defaultFocus && onPress ? <DefaultFocus>{interactiveFrame}</DefaultFocus> : interactiveFrame}
			</View>

			<View className="w-full items-center px-2.5">
				<Text numberOfLines={1} className="text-center font-heading text-[23px] text-foreground">
					{title}
				</Text>
				{subtitle ? (
					<Text numberOfLines={1} className="text-center text-[15px] text-muted-foreground">
						{subtitle}
					</Text>
				) : null}
			</View>
		</View>
	);
}
