import { inSeasonFirst, isSeasonalChant } from '@oremus/content/chant';
import * as Dialog from '@rn-primitives/dialog';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loadDay, todayIso, validIso } from '../content';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';
import { useChant } from './ChantContext';
import { ChantVolume } from './ChantVolume';
import { PixelIcon } from './PixelIcon';
import { action } from './ui/button';
import { GoldRule } from './ui/separator';
import { Text } from './ui/text';

function Playback() {
	const { activeTrack, togglePlayPause, playing, failed, volume, setVolume, stop } = useChant();
	const label = failed ? 'Retry' : playing ? 'Pause' : 'Resume';
	const level = volume === null ? null : Math.round(volume * 100);
	return (
		<View className="gap-1 border-t border-border bg-card px-4 py-2">
			<View className="flex-row items-center gap-2">
				<Pressable role="button" accessibilityLabel="Silence" aria-pressed={!activeTrack} onPress={stop} className={action}>
					<PixelIcon name="mute" scale={1} /><Text className="text-[17px]">Silence</Text>
				</Pressable>
				<Text aria-live="polite" className="flex-1 text-center text-[16px]">
					{activeTrack ? (failed ? 'Audio unavailable' : activeTrack.label) : 'No music playing'}
				</Text>
				<Pressable role="button" disabled={!activeTrack} onPress={togglePlayPause} accessibilityLabel={activeTrack ? label : 'Play'}
					className={cn(action, 'min-w-24', !activeTrack && 'opacity-50')}>
					<PixelIcon name={playing ? 'pause' : 'play'} scale={1} />
					<Text className="text-[17px]">{activeTrack ? label : 'Play'}</Text>
				</Pressable>
			</View>
			{level === null ? (
				<Text className="py-2 text-center text-[16px] text-muted-foreground">Use your device’s volume buttons.</Text>
			) : (
				<View className="flex-row items-center gap-3">
					<Text className="text-[16px] text-muted-foreground">Volume</Text>
					<ChantVolume level={level} onChange={next => setVolume(next / 100)} />
					<Text className="w-11 text-right text-[16px]">{level}%</Text>
				</View>
			)}
		</View>
	);
}

export function ChantLibrary() {
	const { width } = useWindowDimensions();
	const { tracks, trackId, activeTrack, playing, failed, selectTrack } = useChant();
	const params = useLocalSearchParams<{ date?: string }>();
	const date = openDate(validIso(params.date), todayIso());
	const { data: season } = useQuery({
		queryKey: ['chant-season', date], queryFn: async () => (await loadDay(date))?.season ?? null,
		staleTime: Infinity, retry: 1
	});
	return (
		<Dialog.Root>
			<Dialog.Trigger disabled={!tracks.length} className={cn(action, width >= 650 && 'w-28', playing && 'bg-secondary')}
				accessibilityLabel={playing ? 'Sacred chant playing: ' + activeTrack?.label : 'Sacred chant and polyphony'}>
				<PixelIcon name={playing ? 'volume' : 'music'} className={playing ? 'bg-rubric' : 'bg-foreground'} />
				{width >= 650 && <Text className="text-[17px]">{playing ? 'Playing' : 'Chant'}</Text>}
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay focusable={false} className="absolute inset-0 bg-overlay opacity-70" />
				<Dialog.Content className="absolute inset-0 mx-auto w-full max-w-[600px] bg-background">
					<SafeAreaView className="flex-1">
						<View className="flex-row items-center justify-between gap-2 px-4 py-3">
							<Dialog.Title className="shrink font-heading text-[30px] leading-[34px] text-rubric">Sacred Chant &amp; Polyphony</Dialog.Title>
							<Dialog.Close className={action} accessibilityLabel="Close"><PixelIcon name="close" /></Dialog.Close>
						</View>
						<GoldRule />
						<ScrollView role="group" accessibilityLabel="Recordings" contentContainerClassName="gap-2 p-4">
							<Dialog.Description className="mb-1 font-sans text-[17px] text-muted-foreground">
								Choose a recording to repeat as you pray.
							</Dialog.Description>
							{inSeasonFirst(tracks, season).map(track => {
								const active = trackId === track.id;
								const status = failed ? 'Unavailable' : playing ? 'Playing' : 'Paused';
								return (
									<Pressable key={track.id} role="button" accessibilityLabel={track.label} aria-pressed={active}
										onPress={() => selectTrack(track.id)}
										className={cn('flex-row items-center gap-3 rounded-md border bg-card p-3 active:bg-secondary focus:border-ring',
											active ? 'border-foreground bg-secondary' : 'border-border')}>
										<PixelIcon name={active ? playing ? 'volume' : 'play' : 'music'} className="bg-rubric" />
										<View className="flex-1 gap-1">
											<View className="flex-row flex-wrap items-center gap-2">
												<Text className="font-heading text-[24px] leading-[28px]">{track.label}</Text>
												{isSeasonalChant(track, season) && <Text className="text-[15px] text-rubric">In season</Text>}
												{active && <Text className="rounded-sm border border-foreground px-1 text-[15px]">{status}</Text>}
											</View>
											<Text className="text-[16px] leading-[21px] text-muted-foreground">{track.subtitle}</Text>
										</View>
									</Pressable>
								);
							})}
						</ScrollView>
						<Playback />
					</SafeAreaView>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
