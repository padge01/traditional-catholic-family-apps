import type { PrayerSound } from '@oremus/content/prayers';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef } from 'react';
import { Pressable } from 'react-native';
import { usePlaybackError } from '../lib/use-playback-error';
import { action } from './ReadingControls';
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
export function PrayerSoundButton({ sound, responsive }: { sound: PrayerSound; responsive?: boolean }) {
	const player = useAudioPlayer(null);
	const started = useRef(false);
	const { failed, clearError } = usePlaybackError(player);
	const status = useAudioPlayerStatus(player);
	const chant = useChant();
	const playing = status.playing && !failed;

	useEffect(() => chant.registerForegroundPauser(() => player.pause()), [chant, player]);

	const toggle = () => {
		if (playing) {
			player.pause();
			return;
		}
		chant.pause();
		if (!started.current || failed) {
			clearError();
			player.replace({ uri: bundledAssetUri(`media/${sound.file}`) });
			started.current = true;
		} else {
			void player.seekTo(0);
		}
		player.play();
	};

	const label = failed ? 'Retry bells' : playing ? 'Stop the bells' : sound.label;
	if (responsive) {
		return (
			<Pressable role="button" className={action} onPress={toggle} accessibilityLabel={label}>
				<PixelIcon name={playing ? 'mute' : 'volume'} />
				<Text className="text-[18px]">{label}</Text>
			</Pressable>
		);
	}
	return (
		// One width for both words, so the credit beside it never moves.
		<Button
			variant={playing ? 'default' : 'outline'}
			size="sm"
			className="w-[232px] justify-start"
			onPress={toggle}
			accessibilityLabel={label}
		>
			<PixelIcon name={playing ? 'mute' : 'volume'} className={playing ? 'bg-primary-foreground' : 'bg-foreground'} scale={2} />
			<Text className={playing ? 'text-[17px] text-primary-foreground' : 'text-[17px] text-foreground'}>
				{label}
			</Text>
		</Button>
	);
}
