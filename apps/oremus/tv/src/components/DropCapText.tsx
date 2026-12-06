import { Image, Platform, View } from 'react-native';
import { bundledAssetUri } from '../lib/bundled-assets';
import { cn } from '../lib/utils';
import { Text } from './ui/text';

/**
 * Opens a reading, story, or prayer with Oremus's gilded pixel initial (matching web's MissalText).
 * On web, floats the 56×56 pixel initial cleanly inside the paragraph; on native, sets it cleanly beside the text.
 */
export function DropCapText({
	text,
	className,
	size = 56
}: {
	text: string;
	className?: string;
	size?: number;
}) {
	const first = text[0];
	const letter = first && /^[A-Za-z]$/.test(first) ? first.toUpperCase() : null;
	if (!letter) {
		return <Text className={cn('text-[22px] leading-[33px] text-foreground', className)}>{text}</Text>;
	}

	const uri = bundledAssetUri(`initials/${letter}.png`);

	if (Platform.OS === 'web') {
		return (
			<View className="overflow-hidden">
				<Text className={cn('text-[22px] leading-[33px] text-foreground', className)}>
					<img
						src={uri}
						alt={first}
						width={size}
						height={size}
						style={{
							float: 'left',
							width: size,
							height: size,
							marginTop: 5,
							marginRight: 12,
							marginBottom: 2,
							imageRendering: 'pixelated'
						}}
					/>
					{text.slice(1)}
				</Text>
			</View>
		);
	}

	return (
		<View className="flex-row items-start gap-3">
			<Image source={{ uri }} style={{ width: size, height: size, marginTop: 4 }} resizeMode="contain" accessibilityLabel={first} />
			<Text className={cn('flex-1 text-[22px] leading-[33px] text-foreground', className)}>{text.slice(1)}</Text>
		</View>
	);
}
