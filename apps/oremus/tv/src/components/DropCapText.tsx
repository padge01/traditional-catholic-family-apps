import { gildedInitial } from '@oremus/content/initials';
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
	const initial = gildedInitial(text);
	if (!initial) {
		return <Text className={cn('text-[22px] leading-[33px] text-foreground', className)}>{text}</Text>;
	}

	const uri = bundledAssetUri(initial.path);

	if (Platform.OS === 'web') {
		return (
			<View className="overflow-hidden">
				<Text className={cn('text-[22px] leading-[33px] text-foreground', className)}>
					<span aria-hidden="true" style={{ float: 'left', display: 'inline-flex', margin: '5px 12px 2px 0', userSelect: 'none' }}>
						{initial.prefix}
						<img
							src={uri}
							alt=""
							width={size}
							height={size}
							style={{ imageRendering: 'pixelated' }}
						/>
					</span>
					<span className="sr-only">{initial.original}</span>
					{initial.rest}
				</Text>
			</View>
		);
	}

	return (
		<View accessible accessibilityLabel={text} className="flex-row items-start gap-3">
			<View className="flex-row items-start">
				{initial.prefix ? <Text className={className}>{initial.prefix}</Text> : null}
				<Image source={{ uri }} style={{ width: size, height: size, marginTop: 4 }} resizeMode="contain" accessible={false} />
			</View>
			<Text className={cn('flex-1 text-[22px] leading-[33px] text-foreground', className)}>{initial.rest}</Text>
		</View>
	);
}
