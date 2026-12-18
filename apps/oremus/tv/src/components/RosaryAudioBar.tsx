import type { RosarySetId } from '@oremus/content/rosary';
import type { Ref } from 'react';
import { View } from 'react-native';
import { formatAudioTime, type RosaryVoice } from '../audio';
import { useRosaryAudio, type RosaryAudioHandle } from '../lib/use-rosary-audio';
import { PixelIcon } from './PixelIcon';
import { Button } from './ui/button';
import { Text } from './ui/text';

/** The TV's Rosary recording: play, skip back or on, and where it has reached. */
export function RosaryAudioBar({ ref, voice, setId, isActive, initialTime, synced = false, extraLabel = null, onTimeUpdate, onFirstPlay, onOpenVoiceMenu }: {
	ref: Ref<RosaryAudioHandle>;
	voice: RosaryVoice;
	setId: RosarySetId;
	isActive: boolean;
	synced?: boolean;
	initialTime?: number;
	extraLabel?: string | null;
	onTimeUpdate?: (currentTime: number, playing: boolean) => void;
	onFirstPlay: () => void;
	onOpenVoiceMenu: () => void;
}) {
	const { playing, failed, current, duration, togglePlay, seekBy, action } =
		useRosaryAudio(ref, { voice, setId, isActive, initialTime, onTimeUpdate, onFirstPlay });

	return (
		<View className="w-full flex-row items-center gap-3 border-t border-border pt-2.5">
			<Button
				variant={playing ? 'default' : 'outline'}
				size="sm"
				onPress={togglePlay}
				className="w-[105px]"
				accessibilityLabel={`${action} ${voice.label}`}
			>
				<PixelIcon
					name={playing ? 'pause' : 'play'}
					className={playing ? 'bg-primary-foreground' : 'bg-foreground'}
					scale={1}
				/>
				<Text className={playing ? 'text-[17px] text-primary-foreground' : 'text-[17px] text-foreground'}>
					{action}
				</Text>
			</Button>

			<Button
				variant="ghost"
				size="sm"
				label="-15s"
				onPress={() => seekBy(-15)}
				accessibilityLabel="Rewind 15 seconds"
			/>
			<Button
				variant="ghost"
				size="sm"
				label="+15s"
				onPress={() => seekBy(15)}
				accessibilityLabel="Forward 15 seconds"
			/>

			<View className="flex-1 gap-1 px-1">
				<View className="flex-row items-baseline justify-between gap-2">
					<Text numberOfLines={1} className="text-[16px] text-foreground">
						{voice.label}
						{voice.detail ? <Text className="text-muted-foreground"> · {voice.detail}</Text> : null}
						{failed ? <Text className="text-rubric"> · Audio unavailable</Text> : extraLabel ? (
							<Text className="text-rubric"> · {extraLabel}</Text>
						) : synced ? (
							<Text className="text-rubric"> · Synced</Text>
						) : null}
					</Text>
					<Text className="text-[15px] text-muted-foreground">
						{formatAudioTime(current)}
						{duration > 0 ? ` / ${formatAudioTime(duration)}` : ''}
					</Text>
				</View>
				<View className="h-[5px] w-full overflow-hidden rounded-full bg-secondary">
					<View className="h-full bg-gold" style={{ width: `${duration > 0 ? Math.min(100, (current / duration) * 100) : 0}%` }} />
				</View>
			</View>

			<Button
				variant="ghost"
				size="sm"
				label="Voice"
				onPress={onOpenVoiceMenu}
				accessibilityLabel="Change Rosary recording"
			/>
		</View>
	);
}
