import { inSeasonFirst, isSeasonalChant } from '@oremus/content/chant';
import * as Dialog from '@rn-primitives/dialog';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loadDay, todayIso, validIso } from '../content';
import { cn } from '../lib/utils';
import { openDate } from '../local-day';
import { useChant } from './ChantContext';
import { PixelIcon } from './PixelIcon';
import { Action } from './ui/action';
import { Range } from './ui/range';
import { GoldRule } from './ui/separator';
import { Text } from './ui/text';

function Playback() {
	const { activeTrack, togglePlayPause, playing, failed, volume, setVolume, stop } = useChant();
	const label = failed ? 'Retry' : playing ? 'Pause' : 'Resume';
	const level = volume === null ? null : Math.round(volume * 100);
	return (
		<View className="gap-1 border-t border-border bg-card px-4 py-2">
			<View className="flex-row items-center gap-2">
				<Action icon="mute" accessibilityLabel="Silence" aria-pressed={!activeTrack} onPress={stop}>Silence</Action>
				<Text aria-live="polite" className="flex-1 text-center text-label">
					{activeTrack ? (failed ? 'Audio unavailable' : activeTrack.label) : 'No music playing'}
				</Text>
				<Action icon={playing ? 'pause' : 'play'} disabled={!activeTrack} onPress={togglePlayPause} accessibilityLabel={activeTrack ? label : 'Play'} className="min-w-28">
					{activeTrack ? label : 'Play'}
				</Action>
			</View>
			{level === null ? (
				<Text className="py-2 text-center text-label text-muted-foreground">Use your device’s volume buttons.</Text>
			) : (
				<View className="flex-row items-center gap-3">
					<Text className="text-label text-muted-foreground">Volume</Text>
					<Range label="Chant volume" min={8} max={100} value={level} onChange={next => setVolume(next / 100)} />
					<Text className="w-11 text-right text-label">{level}%</Text>
				</View>
			)}
		</View>
	);
}

/** The chant recordings, opened from the header or, as a `row`, from the phone's menu. */
export function ChantLibrary({ row }: { row?: boolean }) {
	const { tracks, trackId, activeTrack, playing, failed, selectTrack } = useChant();
	const params = useLocalSearchParams<{ date?: string }>();
	const date = openDate(validIso(params.date), todayIso());
	const { data: season } = useQuery({
		queryKey: ['chant-season', date], queryFn: async () => (await loadDay(date))?.season ?? null,
		staleTime: Infinity, retry: 1
	});
	const label = playing ? 'Sacred chant playing: ' + activeTrack?.label : 'Sacred chant and polyphony';
	return (
		<Dialog.Root>
			<Dialog.Trigger asChild disabled={!tracks.length} accessibilityLabel={label}>
				{row ? (
					<Action variant="ghost" className="justify-start gap-3 px-0">
						<View className="w-8 items-center"><PixelIcon name={playing ? 'volume' : 'music'} className={playing ? 'bg-rubric' : undefined} /></View>
						<Text className="text-reading">Chant</Text>
						<Text numberOfLines={1} className="flex-1 text-right text-muted-foreground">{playing ? activeTrack?.label : 'Silent'}</Text>
						<PixelIcon name="right" scale={1} className="bg-rubric" />
					</Action>
				) : <Action variant="ghost" icon={playing ? 'volume' : 'music'} iconClass={playing ? 'bg-rubric' : undefined} className={cn('px-0', playing && 'bg-secondary')} />}
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay focusable={false} className="absolute inset-0 bg-overlay opacity-70" />
				<Dialog.Content className="absolute inset-0 mx-auto w-full max-w-[600px] bg-background">
					<SafeAreaView className="flex-1">
						<View className="flex-row items-center justify-between gap-2 px-4 py-3">
							<Dialog.Title className="shrink font-heading text-heading text-rubric">Sacred Chant &amp; Polyphony</Dialog.Title>
							<Dialog.Close asChild accessibilityLabel="Close"><Action variant="ghost" icon="close" className="px-0" /></Dialog.Close>
						</View>
						<GoldRule />
						<ScrollView role="group" accessibilityLabel="Recordings" contentContainerClassName="gap-2 p-4">
							<Dialog.Description className="mb-1 font-sans text-label text-muted-foreground">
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
												<Text className="font-heading text-section">{track.label}</Text>
												{isSeasonalChant(track, season) && <Text className="text-fine text-rubric">In season</Text>}
												{active && <Text className="rounded-sm border border-foreground px-1 text-fine">{status}</Text>}
											</View>
											<Text className="text-label text-muted-foreground">{track.subtitle}</Text>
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
