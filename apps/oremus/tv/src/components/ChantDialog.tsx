import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { DefaultFocus, SpatialNavigationFocusableView, SpatialNavigationView } from 'react-tv-space-navigation';
import { CHANT_CREDITS, inSeasonFirst, isSeasonalChant, type ChantTrack } from '@oremus/content/chant';
import { cn } from '../lib/utils';
import { useChant } from './ChantContext';
import { PixelIcon } from './PixelIcon';
import { useSaveAudio } from './SaveAudio';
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

	return <DefaultFocus enable={active}>{card}</DefaultFocus>;
}

function ChantCard({
	track,
	active,
	playing,
	failed,
	seasonal,
	onSelect
}: {
	track: ChantTrack;
	active: boolean;
	playing: boolean;
	failed: boolean;
	seasonal: boolean;
	onSelect: () => void;
}) {
	const stateText = active ? (failed ? 'Unavailable' : playing ? 'Playing' : 'Paused') : null;
	const card = (
		<SpatialNavigationFocusableView onSelect={onSelect}>
			{({ isFocused }) => (
				<View
					className={cn(
						'h-[128px] w-full justify-center gap-3 rounded-[4px] border-2 px-5 py-4',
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
							<Text numberOfLines={2} className="flex-1 font-heading text-[26px] leading-[30px] text-foreground">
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

	return <DefaultFocus enable={active}>{card}</DefaultFocus>;
}

/** Recordings on one page of the chooser: a calm 2×3 grid that needs no scrolling. */
const PER_PAGE = 6;

/**
 * Full-stage Sacred Chant & Polyphony chooser for TV: Silence and six recordings to a page, the season's own first,
 * with zero scrolling, clear non-colour indicators (Playing / Paused / In season), and instant D-pad selection.
 */
export function ChantDialog({ season }: { season: string }) {
	const { tracks, trackId, activeTrack, playing, failed, dialogOpen, closeDialog, selectTrack, togglePlayPause, stop } = useChant();
	const action = failed ? 'Retry' : playing ? 'Pause' : 'Resume';
	const saveAudioButton = useSaveAudio(dialogOpen);

	const ordered = useMemo(() => inSeasonFirst(tracks, season), [tracks, season]);
	const pages = Math.max(1, Math.ceil(ordered.length / PER_PAGE));
	const [page, setPage] = useState(0);
	const shown = Math.min(page, pages - 1);
	// Open on the page that holds what is playing.
	useEffect(() => {
		if (!dialogOpen) return;
		const at = ordered.findIndex((track) => track.id === trackId);
		setPage(at < 0 ? 0 : Math.floor(at / PER_PAGE));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [dialogOpen]);

	const visible = ordered.slice(shown * PER_PAGE, (shown + 1) * PER_PAGE);
	const rows: ChantTrack[][] = [];
	for (let i = 0; i < visible.length; i += 2) {
		rows.push(visible.slice(i, i + 2));
	}
	const credits = [...new Set(visible.map((track) => track.source).filter((source) => source !== undefined))].map((source) => CHANT_CREDITS[source]);

	return (
		<TVDialog
			open={dialogOpen}
			onOpenChange={(open) => {
				if (!open) closeDialog();
			}}
			title="Sacred Chant & Polyphony"
			headerRight={
				<View className="flex-row items-center gap-2.5">
					{pages > 1 && (
						<>
							<Text className="mr-1 text-[16px] text-muted-foreground">
								Page {shown + 1} of {pages}
							</Text>
							<Button
								variant="outline"
								size="sm"
								disabled={shown === 0}
								onPress={() => setPage(shown - 1)}
								accessibilityLabel="Previous page of recordings"
							>
								<PixelIcon name="left" className="bg-foreground" scale={1} />
								<Text className="text-[16px] text-foreground">Prev</Text>
							</Button>
							<Button
								variant="outline"
								size="sm"
								disabled={shown >= pages - 1}
								onPress={() => setPage(shown + 1)}
								accessibilityLabel="Next page of recordings"
							>
								<Text className="text-[16px] text-foreground">Next</Text>
								<PixelIcon name="right" className="bg-foreground" scale={1} />
							</Button>
						</>
					)}
					{saveAudioButton}
					{activeTrack && (
						<Button
							variant={playing ? 'default' : 'outline'}
							size="sm"
							onPress={togglePlayPause}
							accessibilityLabel={`${action} ${activeTrack.label}`}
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
					)}
					<Button variant="outline" size="sm" label="Close" onPress={closeDialog} />
				</View>
			}
		>
			<GoldRule />
			<View className="flex-1 gap-3.5 pt-4">
				<SilenceRow active={!trackId} onSelect={stop} />

				{rows.map((row, rowIndex) => (
					<SpatialNavigationView key={`${shown}-${rowIndex}`} direction="horizontal">
						<View className="w-full flex-row gap-3.5">
							{row.map((track) => (
								<View key={track.id} className="flex-1">
									<ChantCard
										track={track}
										active={trackId === track.id}
										playing={trackId === track.id && playing}
										failed={trackId === track.id && failed}
										seasonal={isSeasonalChant(track, season)}
										onSelect={() => selectTrack(track.id)}
									/>
								</View>
							))}
							{row.length === 1 && <View className="flex-1" />}
						</View>
					</SpatialNavigationView>
				))}
				{credits.map((credit) => (
					<Text key={credit} numberOfLines={1} className="text-center text-[15px] leading-[19px] text-muted-foreground">
						{credit}
					</Text>
				))}
			</View>
		</TVDialog>
	);
}
