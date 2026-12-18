import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { ROSARY_SETS, type RosarySetId } from '@oremus/content/rosary';
import { audioTrackUri, formatAudioTime, type RosaryVoice } from '../audio';
import { usePlaybackError } from '../lib/use-playback-error';
import { useChant } from './ChantContext';
import { cn } from '../lib/utils';
import { action as control } from './ReadingControls';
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
	responsive?: boolean;
	initialTime?: number;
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
	{ voice, setId, isActive, responsive, initialTime = 0, synced = false, extraLabel = null, onTimeUpdate, onFirstPlay, onOpenVoiceMenu },
	ref
) {
	const player = useAudioPlayer(null, { updateInterval: 500 });
	const status = useAudioPlayerStatus(player);
	const { failed, clearError } = usePlaybackError(player);
	const started = useRef(false);
	const [pending, setPending] = useState<number | null>(initialTime || null);
	const lastPosition = useRef(initialTime);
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
		if (pending !== null && started.current && status.isLoaded && !failed) {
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
				// Set the initial web position inside the user gesture, before audio can sound.
				if (Platform.OS === 'web' && lastPosition.current) {
					void player.seekTo(lastPosition.current);
					setPending(null);
				}
				started.current = true;
			}
			if (responsive) {
				player.setActiveForLockScreen(true, {
					title: ROSARY_SETS[setId].name, artist: voice.label, albumTitle: 'Oremus'
				}, {
					showSeekForward: true, showSeekBackward: true,
					seekForwardIntervalSeconds: 15, seekBackwardIntervalSeconds: 15
				});
			}
			player.play();
		}
	};

	const seekBy = (delta: number) => {
		const target = Math.max(0, duration > 0 ? Math.min(duration, current + delta) : current + delta);
		seek(target);
	};
	const action = failed ? 'Retry' : status.playing ? 'Pause' : 'Play';

	if (responsive) {
		return (
			<View className="flex-row items-center gap-2">
				<Pressable role="button" className={cn(control, 'w-[82px]')} onPress={togglePlay} accessibilityLabel={`${action} ${voice.label}`}>
					<PixelIcon name={status.playing ? 'pause' : 'play'} scale={1} />
					<Text className="text-[17px]">{action}</Text>
				</Pressable>
				<Pressable role="button" accessibilityLabel="Change Rosary recording" onPress={onOpenVoiceMenu}
					className="min-h-11 flex-1 justify-center rounded border border-transparent focus:border-ring">
					<Text numberOfLines={1} className="text-[16px]">{voice.label}</Text>
					<Text numberOfLines={1} className="text-[14px] text-muted-foreground">
						{failed ? 'Audio unavailable' : extraLabel || [formatAudioTime(current), duration ? formatAudioTime(duration) : voice.detail].filter(Boolean).join(' · ')}
					</Text>
					<View className="mt-1 h-[3px] bg-secondary"><View className="h-full bg-gold" style={{ width: `${pct}%` }} /></View>
				</Pressable>
				{[-15, 15].map(delta => (
					<Pressable key={delta} role="button" className={cn(control, 'px-1')} onPress={() => seekBy(delta)}
						accessibilityLabel={delta < 0 ? 'Rewind 15 seconds' : 'Forward 15 seconds'}>
						<Text className="text-[16px]">{delta < 0 ? '−15s' : '+15s'}</Text>
					</Pressable>
				))}
			</View>
		);
	}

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
