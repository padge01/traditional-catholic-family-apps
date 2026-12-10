import type { PrayerSound } from '@oremus/content/prayers';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect } from 'react';
import { bundledAssetUri } from '../lib/bundled-assets';
import { useChant } from './ChantContext';
import { PixelIcon } from './PixelIcon';
import { Button } from './ui/button';
import { Text } from './ui/text';

/**
 * A recording that goes with a prayer, such as the Angelus bells, on `expo-audio`: one button that rings it and, while it
 * plays, stops it. Playing is shown by the words and the icon changing as well as the fill, never by colour alone.
 * Starting it pauses the chant; starting the chant stops it. Leaving the prayer stops it too.
 */
export function PrayerSoundButton({ sound }: { sound: PrayerSound }) {
	const player = useAudioPlayer({ uri: bundledAssetUri(`media/${sound.file}`) });
	const status = useAudioPlayerStatus(player);
	const chant = useChant();
	const playing = status.playing;

	useEffect(() => chant.registerForegroundPauser(() => player.pause()), [chant, player]);

	const toggle = () => {
		if (playing) {
			player.pause();
			return;
		}
		chant.pause();
		player.seekTo(0);
		player.play();
	};

	return (
		// One width for both words, so the credit beside it never moves.
		<Button
			variant={playing ? 'default' : 'outline'}
			size="sm"
			className="w-[232px] justify-start"
			onPress={toggle}
			accessibilityLabel={playing ? 'Stop the bells' : sound.label}
		>
			<PixelIcon name={playing ? 'mute' : 'volume'} className={playing ? 'bg-primary-foreground' : 'bg-foreground'} scale={2} />
			<Text className={playing ? 'text-[17px] text-primary-foreground' : 'text-[17px] text-foreground'}>
				{playing ? 'Stop the bells' : sound.label}
			</Text>
		</Button>
	);
}
