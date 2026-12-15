import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';
import type { RosarySetId } from '@oremus/content/rosary';
import { audioTrackUri, formatAudioTime, type RosaryVoice } from '../audio';
import { usePlaybackError } from '../lib/use-playback-error';
import { useChant } from './ChantContext';
import { PixelIcon } from './PixelIcon';
import { Button } from './ui/button';
import { Text } from './ui/text';

export interface RosaryAudioHandle {
	seekTo: (seconds: number) => void;
	pause: () => void;
}

export interface RosaryAudioBarProps {
	voice: RosaryVoice;
	setId: RosarySetId;
	isActive: boolean;
	synced?: boolean;
	extraLabel?: string | null;
	onTimeUpdate?: (currentTime: number, playing: boolean) => void;
	onFirstPlay: () => void;
	onOpenVoiceMenu: () => void;
}

/**
 * Calm living-room Rosary audio bar powered by Expo's official `expo-audio` package.
 * - Automatically pauses when the Rosary screen loses navigation focus.
 * - Reports live playback position so cued recordings auto-advance beads and paintings hands-free.
 */
export const RosaryAudioBar = forwardRef<RosaryAudioHandle, RosaryAudioBarProps>(function RosaryAudioBar(
	{ voice, setId, isActive, synced = false, extraLabel = null, onTimeUpdate, onFirstPlay, onOpenVoiceMenu },
	ref
) {
	const player = useAudioPlayer(null, { updateInterval: 500 });
	const status = useAudioPlayerStatus(player);
	const { failed, clearError } = usePlaybackError(player);
	const started = useRef(false);
	const [pending, setPending] = useState<number | null>(null);
	const lastPosition = useRef(0);
	const chant = useChant();
	const seek = useCallback((seconds: number) => {
		const target = Math.max(0, seconds);
		lastPosition.current = target;
		if (started.current && status.isLoaded && !failed) void player.seekTo(target);
		else setPending(target);
	}, [failed, player, status.isLoaded]);

	// Mutually exclusive audio focus: starting Chant pauses Rosary, and starting Rosary pauses Chant.
	useEffect(() => chant.registerForegroundPauser(() => player.pause()), [chant, player]);

	useImperativeHandle(
		ref,
		() => ({
			seekTo: seek,
			pause: () => {
				player.pause();
			}
		}),
		[player, seek]
	);

	useEffect(() => {
		if (!isActive) player.pause();
	}, [isActive, player]);

	const duration = status.duration > 0 ? status.duration : 0;
	const current = pending ?? (failed ? lastPosition.current : Math.max(0, status.currentTime ?? 0));
	const pct = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;

	useEffect(() => {
		if (pending !== null && status.isLoaded && !failed) {
			void player.seekTo(pending);
			setPending(null);
			return;
		}
		const following = status.playing && status.isLoaded && !failed;
		if (following) lastPosition.current = current;
		onTimeUpdate?.(current, following);
	}, [current, failed, pending, player, status.isLoaded, status.playing, onTimeUpdate]);

	const togglePlay = () => {
		if (status.playing && !failed) {
			player.pause();
		} else {
			chant.pause();
			if (!started.current || failed) {
				clearError();
				player.replace({ uri: audioTrackUri(voice, setId) });
				if (!started.current) onFirstPlay();
				else setPending(lastPosition.current);
				started.current = true;
			}
			player.play();
		}
	};

	const seekBy = (delta: number) => {
		const target = Math.max(0, duration > 0 ? Math.min(duration, current + delta) : current + delta);
		seek(target);
	};
	const action = failed ? 'Retry' : status.playing ? 'Pause' : 'Play';

	return (
		<View className="w-full flex-row items-center gap-3 border-t border-border pt-2.5">
			<Button
				variant={status.playing ? 'default' : 'outline'}
				size="sm"
				onPress={togglePlay}
				className="w-[105px]"
				accessibilityLabel={`${action} ${voice.label}`}
			>
				<PixelIcon
					name={status.playing ? 'pause' : 'play'}
					className={status.playing ? 'bg-primary-foreground' : 'bg-foreground'}
					scale={1}
				/>
				<Text className={status.playing ? 'text-[17px] text-primary-foreground' : 'text-[17px] text-foreground'}>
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
					<View className="h-full bg-gold" style={{ width: `${pct}%` }} />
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
});
