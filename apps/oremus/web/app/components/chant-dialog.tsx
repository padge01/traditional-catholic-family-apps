import { CHANT_CREDITS, inSeasonFirst, isSeasonalChant } from '@oremus/content/chant';
import { PixelIcon } from '~/components/pixel-icon';
import { Button } from '~/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '~/components/ui/dialog';
import { useChant } from '~/lib/chant';
import { cn } from '~/lib/utils';

export function ChantButton({ labelled = false, onOpen }: { labelled?: boolean; onOpen?: () => void }) {
	const { tracks, playing, activeTrack, setOpen } = useChant();
	if (tracks.length === 0) return null;

	const openDialog = () => {
		onOpen?.();
		setOpen(true);
	};

	const ariaLabel =
		playing && activeTrack
			? `Sacred chant playing: ${activeTrack.label}. Open chant player`
			: 'Sacred chant and polyphony';

	if (labelled) {
		return (
			<Button
				variant="ghost"
				className="h-12 w-full justify-start gap-3 px-0 text-xl text-muted-foreground"
				onClick={openDialog}
				aria-label={ariaLabel}
			>
				<PixelIcon name={playing ? 'volume' : 'music'} className={playing ? 'text-rubric' : undefined} />
				<span className={playing ? 'text-foreground' : undefined}>
					{playing ? `Playing · ${activeTrack?.label ?? 'Chant'}` : 'Sacred Chant'}
				</span>
			</Button>
		);
	}

	return (
		<Button
			variant={playing ? 'outline' : 'ghost'}
			className="h-11 gap-2 px-3 text-base text-foreground"
			onClick={openDialog}
			aria-label={ariaLabel}
		>
			<PixelIcon name={playing ? 'volume' : 'music'} className={playing ? 'text-rubric' : undefined} />
			<span>{playing ? 'Playing' : 'Chant'}</span>
		</Button>
	);
}

/** Accessible Base UI Dialog for selecting Silence or one of the sacred chant & polyphony recordings. */
export function ChantDialog({ season }: { season?: string }) {
	const { tracks, trackId, activeTrack, playing, volume, open, setOpen, selectTrack, togglePlayPause, stop, setVolume } = useChant();
	if (tracks.length === 0) return null;
	const credits = [...new Set(tracks.map((track) => track.source).filter((source) => source !== undefined))].map((source) => CHANT_CREDITS[source]);

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent className="max-h-[88dvh] overflow-y-auto border-2 border-double border-gold bg-card p-5 sm:max-w-lg sm:p-6">
				<DialogHeader className="pr-8">
					<DialogTitle className="font-heading text-[2rem] leading-none font-normal text-rubric">
						Sacred Chant &amp; Polyphony
					</DialogTitle>
					<DialogDescription className="text-base text-muted-foreground">
						Gregorian chant to pray by. The season’s own comes first.
					</DialogDescription>
				</DialogHeader>

				<div className="flex flex-col gap-2" role="group" aria-label="Chant recordings">
					<button
						type="button"
						onClick={stop}
						aria-pressed={!trackId}
						className={cn(
							'flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
							!trackId ? 'border-2 border-foreground bg-paper' : 'border-border bg-background/60'
						)}
					>
						<span className="flex min-w-0 items-center gap-3">
							<PixelIcon name={!trackId ? 'check' : 'mute'} className={!trackId ? 'shrink-0 text-rubric' : 'shrink-0 text-muted-foreground'} />
							<span className="flex min-w-0 flex-col">
								<span className="text-lg leading-tight text-foreground">Silence</span>
								<span className="text-sm text-muted-foreground">Pray quietly without background music</span>
							</span>
						</span>
						{!trackId && (
							<span className="shrink-0 rounded border border-foreground px-2 py-0.5 text-xs text-foreground">Active</span>
						)}
					</button>

					{inSeasonFirst(tracks, season).map((track) => {
						const active = trackId === track.id;
						const seasonal = isSeasonalChant(track, season);
						const statusLabel = active ? (playing ? 'Playing' : 'Paused') : null;
						return (
							<button
								key={track.id}
								type="button"
								onClick={() => selectTrack(track.id)}
								aria-pressed={active}
								className={cn(
									'flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
									active ? 'border-2 border-foreground bg-paper' : 'border-border bg-background/60'
								)}
							>
								<span className="flex min-w-0 items-center gap-3">
									<PixelIcon
										name={active && playing ? 'volume' : 'music'}
										className={active ? 'shrink-0 text-rubric' : 'shrink-0 text-muted-foreground'}
									/>
									<span className="flex min-w-0 flex-col">
										<span className="text-lg leading-tight text-foreground">{track.label}</span>
										<span className="text-sm leading-snug text-muted-foreground">{track.subtitle}</span>
									</span>
								</span>
								<span className="flex shrink-0 flex-col items-end gap-1">
									{seasonal && (
										<span className="rounded border border-gold px-2 py-0.5 text-xs text-rubric">In season</span>
									)}
									{statusLabel && (
										<span className="rounded border border-foreground px-2 py-0.5 text-xs text-foreground">
											{statusLabel}
										</span>
									)}
								</span>
							</button>
						);
					})}
				</div>

				{activeTrack && (
					<div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
						<Button variant="outline" size="sm" onClick={togglePlayPause} className="gap-2 text-base">
							<PixelIcon name={playing ? 'mute' : 'volume'} scale={1} />
							{playing ? 'Pause' : 'Resume'}
						</Button>
						<label className="flex flex-1 items-center gap-3 text-sm text-muted-foreground">
							<span>Volume</span>
							<input
								type="range"
								min={0.08}
								max={1}
								step={0.02}
								value={volume}
								onChange={(e) => setVolume(Number(e.currentTarget.value))}
								aria-label="Chant volume"
								className="h-2 flex-1 cursor-pointer accent-primary"
							/>
							<span className="w-9 text-right tabular-nums">{Math.round(volume * 100)}%</span>
						</label>
					</div>
				)}
				{credits.map((credit) => (
					<p key={credit} className="text-xs leading-snug text-muted-foreground">{credit}</p>
				))}
			</DialogContent>
		</Dialog>
	);
}
