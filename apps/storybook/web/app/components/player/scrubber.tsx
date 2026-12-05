import { useState } from 'react';
import { usePlayer, useCurrentTime } from '~/audio/player';
import { Slider } from '~/components/ui/slider';
import { clock } from '~/lib/format';

/**
 * Where the recording is, and a bar to move through it (Base UI's slider: drag, tap, or the arrow keys). While it is
 * dragged the time shown follows the finger, and the recording moves when it is let go.
 */
export function Scrubber({ className }: { className?: string }) {
	const player = usePlayer();
	const time = useCurrentTime();
	const [dragging, setDragging] = useState<number | null>(null);
	const duration = player.duration || player.track?.duration || 0;
	const shown = dragging ?? Math.min(time, duration);
	return (
		<div className={className}>
			<Slider
				min={0}
				max={Math.max(duration, 1)}
				step={1}
				value={shown}
				disabled={!player.track}
				thumbLabel="Position"
				getAriaValueText={() => `${clock(shown)} of ${clock(duration)}`}
				onValueChange={(v) => setDragging(Array.isArray(v) ? v[0] : v)}
				onValueCommitted={(v) => {
					player.seek(Array.isArray(v) ? v[0] : v);
					setDragging(null);
				}}
			/>
			<div className="flex justify-between text-sm text-muted-foreground tabular-nums" aria-hidden="true">
				<span data-testid="time">{clock(shown)}</span>
				<span>-{clock(Math.max(0, duration - shown))}</span>
			</div>
		</div>
	);
}
