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
	wrapCaption?: boolean;
}

/**
 * Gilded double-gold picture frame on a vellum/plum mount, sized precisely to its box with zero clipping.
 * Uses `SpatialNavigationFocusableView` when pressable (full-screen art view), with no nested button elements.
 */
export function Frame({ uri, width, height, title, subtitle, faded = false, onPress, defaultFocus = false, wrapCaption = false }: FrameProps) {
	const [box, setBox] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
	const full = pictureUpgrade(uri);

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

	const renderFrame = (isFocused: boolean) => (
		<View className={cn('rounded-[2px] border-2 p-[2px]', isFocused ? 'border-ring' : 'border-transparent')}>
			<View className={cn('border border-gold bg-card p-[2px]', faded && 'opacity-55')}>
				<View className="border border-gold bg-card p-[7px]">
					{imgW > 0 && imgH > 0 ? (
						<View key={uri} style={{ width: imgW, height: imgH }}>
							<Image source={{ uri }} style={{ width: imgW, height: imgH }} resizeMode="contain" accessibilityLabel={title} />
							{full && <Image accessible={false} source={{ uri: full }} style={{ position: 'absolute', width: imgW, height: imgH }} resizeMode="contain" />}
						</View>
					) : (
						<View className="h-40 w-40" />
					)}
				</View>
			</View>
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
				<Text numberOfLines={wrapCaption ? undefined : 1} className="text-center font-heading text-[23px] text-foreground">
					{title}
				</Text>
				{subtitle ? (
					<Text numberOfLines={wrapCaption ? undefined : 1} className="text-center text-[15px] text-muted-foreground">
						{subtitle}
					</Text>
				) : null}
			</View>
		</View>
	);
}
