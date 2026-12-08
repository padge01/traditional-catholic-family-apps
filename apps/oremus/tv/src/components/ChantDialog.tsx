import { View } from 'react-native';
import { DefaultFocus, SpatialNavigationFocusableView, SpatialNavigationView } from 'react-tv-space-navigation';
import { isSeasonalChant, type ChantTrack } from '@oremus/content/chant';
import { cn } from '../lib/utils';
import { useChant } from './ChantContext';
import { PixelIcon } from './PixelIcon';
import { Button } from './ui/button';
import { TVDialog } from './ui/dialog';
import { GoldRule } from './ui/separator';
import { Text } from './ui/text';

function SilenceRow({ active, onSelect }: { active: boolean; onSelect: () => void }) {
	const card = (
		<SpatialNavigationFocusableView onSelect={onSelect}>
			{({ isFocused }) => (
				<View
					className={cn(
						'w-full flex-row items-center justify-between gap-4 rounded-[4px] border-2 px-5 py-3.5',
						isFocused
							? 'border-ring bg-accent'
							: active
								? 'border-foreground bg-card'
								: 'border-border bg-card'
					)}
					accessibilityLabel={active ? 'Silence, active now' : 'Silence, pray quietly without music'}
				>
					<View className="flex-1 flex-row items-center gap-3.5">
						<PixelIcon name={active ? 'check' : 'mute'} className={active ? 'bg-rubric' : 'bg-muted-foreground'} scale={2} />
						<View className="flex-1 gap-0.5">
							<Text className="text-[20px] leading-[24px] text-foreground">Silence</Text>
							<Text numberOfLines={1} className="text-[16px] leading-[20px] text-muted-foreground">
								Pray quietly without background music
							</Text>
						</View>
					</View>
					{active && (
						<View className="shrink-0 rounded-[4px] border border-foreground px-2.5 py-1">
							<Text className="text-[15px] text-foreground">Active</Text>
						</View>
					)}
				</View>
			)}
		</SpatialNavigationFocusableView>
	);

	return active ? <DefaultFocus>{card}</DefaultFocus> : card;
}

function ChantCard({
	track,
	active,
	playing,
	seasonal,
	onSelect
}: {
	track: ChantTrack;
	active: boolean;
	playing: boolean;
	seasonal: boolean;
	onSelect: () => void;
}) {
	const stateText = active ? (playing ? 'Playing' : 'Paused') : null;
	const card = (
		<SpatialNavigationFocusableView onSelect={onSelect}>
			{({ isFocused }) => (
				<View
					className={cn(
						'h-[138px] w-full justify-center gap-3 rounded-[4px] border-2 px-5 py-4',
						isFocused
							? 'border-ring bg-accent'
							: active
								? 'border-foreground bg-card'
								: 'border-border bg-card'
					)}
					accessibilityLabel={`${track.label}${stateText ? `, ${stateText}` : ''}${seasonal ? ', in season' : ''}`}
				>
					<View className="w-full flex-row items-start justify-between gap-3">
						<View className="flex-1 flex-row items-center gap-3">
							<PixelIcon
								name={active && playing ? 'volume' : active ? 'pause' : 'music'}
								className={active ? 'bg-rubric' : 'bg-muted-foreground'}
								scale={2}
							/>
							<Text numberOfLines={1} className="flex-1 font-heading text-[26px] leading-[30px] text-foreground">
								{track.label}
							</Text>
						</View>
						<View className="shrink-0 flex-row items-center gap-2">
							{seasonal && (
								<View className="rounded-[4px] border border-gold px-2 py-0.5">
									<Text className="text-[14px] text-rubric">In season</Text>
								</View>
							)}
							{stateText && (
								<View className="rounded-[4px] border border-foreground px-2 py-0.5">
									<Text className="text-[14px] text-foreground">{stateText}</Text>
								</View>
							)}
						</View>
					</View>

					<Text numberOfLines={2} className="text-[17px] leading-[24px] text-muted-foreground">
						{track.subtitle}
					</Text>
				</View>
			)}
		</SpatialNavigationFocusableView>
	);

	return active ? <DefaultFocus>{card}</DefaultFocus> : card;
}

/**
 * Full-stage Sacred Chant & Polyphony chooser for TV: fits Silence and all 6 recordings in one calm 2×3 grid
 * with zero scrolling, clear non-colour indicators (Playing / Paused / In season), and instant D-pad selection.
 */
export function ChantDialog({ season }: { season: string }) {
	const { tracks, trackId, activeTrack, playing, dialogOpen, closeDialog, selectTrack, togglePlayPause, stop } = useChant();

	const rows: ChantTrack[][] = [];
	for (let i = 0; i < tracks.length; i += 2) {
		rows.push(tracks.slice(i, i + 2));
	}

	return (
		<TVDialog
			open={dialogOpen}
			onOpenChange={(open) => {
				if (!open) closeDialog();
			}}
			title="Sacred Chant & Polyphony"
			headerRight={
				<View className="flex-row items-center gap-2.5">
					{activeTrack && (
						<Button
							variant={playing ? 'default' : 'outline'}
							size="sm"
							onPress={togglePlayPause}
							accessibilityLabel={playing ? `Pause ${activeTrack.label}` : `Resume ${activeTrack.label}`}
						>
							<PixelIcon
								name={playing ? 'pause' : 'play'}
								className={playing ? 'bg-primary-foreground' : 'bg-foreground'}
								scale={1}
							/>
							<Text className={playing ? 'text-[17px] text-primary-foreground' : 'text-[17px] text-foreground'}>
								{playing ? 'Pause' : 'Resume'}
							</Text>
						</Button>
					)}
					<Button variant="outline" size="sm" label="Close" onPress={closeDialog} />
				</View>
			}
		>
			<GoldRule />
			<View className="flex-1 gap-3.5 pt-4">
				<SilenceRow active={!trackId} onSelect={stop} />

				{rows.map((row, rowIndex) => (
					<SpatialNavigationView key={rowIndex} direction="horizontal">
						<View className="w-full flex-row gap-3.5">
							{row.map((track) => (
								<View key={track.id} className="flex-1">
									<ChantCard
										track={track}
										active={trackId === track.id}
										playing={trackId === track.id && playing}
										seasonal={isSeasonalChant(track, season)}
										onSelect={() => selectTrack(track.id)}
									/>
								</View>
							))}
							{row.length === 1 && <View className="flex-1" />}
						</View>
					</SpatialNavigationView>
				))}
			</View>
		</TVDialog>
	);
}
