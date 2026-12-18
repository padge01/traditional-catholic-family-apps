import * as Dialog from '@rn-primitives/dialog';
import { useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, View, type LayoutChangeEvent } from 'react-native';
import { cn } from '../lib/utils';
import { fit, FRAME_EDGE, GildedPicture } from './Frame';
import { ReadingDialog } from './ReadingDialog';
import { ReadingText } from './ReadingPreferences';
import { FOCUS } from './ui/action';
import { Text } from './ui/text';

export type Art = {
	uri: string;
	w: number;
	h: number;
	title: string;
	by?: string;
	faded?: boolean;
	/** What to read under the painting when it is opened full screen; without it the painting does not open. */
	details?: ReactNode;
	/** The button's words for a screen reader. */
	open?: string;
};

/** A painting in its frame, as large as its room allows, with its name just beneath it. */
export function Painting({ art, room, caption = true, onCaption }: {
	art: Art;
	room: { w: number; h: number };
	caption?: boolean;
	onCaption?: (event: LayoutChangeEvent) => void;
}) {
	const size = fit(art.w, art.h, { w: room.w - FRAME_EDGE, h: room.h - FRAME_EDGE });
	const picture = <GildedPicture uri={art.uri} {...size} title={art.title} faded={art.faded} />;
	return (
		<View className="items-center gap-2">
			{art.details ? (
				<Dialog.Root>
					<Dialog.Trigger asChild accessibilityLabel={art.open}>
						<Pressable className={cn('border border-transparent', FOCUS)}>{picture}</Pressable>
					</Dialog.Trigger>
					<ReadingDialog full title={art.title} description={art.by ?? ''}>
						<Image source={{ uri: art.uri }} resizeMode="contain" accessibilityLabel={art.title} className="m-2 flex-1" />
						<ScrollView className="mx-auto max-h-[25%] w-full max-w-[840px] grow-0" contentContainerClassName="gap-2 px-4 pb-4">
							<ReadingText>{art.details}</ReadingText>
						</ScrollView>
					</ReadingDialog>
				</Dialog.Root>
			) : picture}
			{caption && (
				<View className="items-center px-2" onLayout={onCaption}>
					<Text className="text-center font-heading text-section">{art.title}</Text>
					{!!art.by && <Text className="text-center text-fine text-muted-foreground">{art.by}</Text>}
				</View>
			)}
		</View>
	);
}

/** A painting that fills the height it is given, with its name and anything under it (the order of the prayers) kept in view. */
export function PaintingColumn({ art, caption, children }: { art?: Art; caption?: boolean; children?: ReactNode }) {
	const [room, setRoom] = useState({ w: 0, h: 0 });
	// Right at once for a name on one line, so the painting does not change size as it appears.
	const [named, setNamed] = useState(caption === false ? 0 : art?.by ? 55 : 35);
	const [under, setUnder] = useState<number | null>(children ? null : 0);
	const height = room.h - named - (children ? (under ?? 0) + 16 : 0) - 2;
	return (
		<View className="flex-1 gap-4" onLayout={({ nativeEvent: { layout } }) => setRoom({ w: layout.width, h: layout.height })}>
			{/* In a very short window what stands under the painting matters more. */}
			{art && under !== null && height >= 100 && (
				<Painting art={art} caption={caption} onCaption={event => setNamed(event.nativeEvent.layout.height + 8)}
					room={{ w: room.w, h: height }} />
			)}
			{children && <View className={under === null ? 'opacity-0' : undefined} onLayout={event => setUnder(event.nativeEvent.layout.height)}>{children}</View>}
		</View>
	);
}
