import { Check, Gauge } from 'lucide-react';
import { usePlayer } from '~/audio/player';
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group';
import { SPEEDS, type Speed } from '~/lib/progress';
import { cn } from '~/lib/utils';

/** Playback speed for audiobooks (0.75× to 1.5×), remembered across sessions. Chosen speed gets a tick and border. */
export function SpeedChooser({ className }: { className?: string }) {
	const player = usePlayer();
	return (
		<section aria-labelledby="speed-title" className={cn('flex flex-col gap-2', className)}>
			<h2 id="speed-title" className="flex items-center gap-2 text-base text-muted-foreground">
				<Gauge className="size-4" aria-hidden="true" />
				Speed
			</h2>
			<ToggleGroup
				value={[String(player.speed)]}
				onValueChange={(v) => {
					const next = Number(v[0]) as Speed;
					if ((SPEEDS as readonly number[]).includes(next)) player.setSpeed(next);
				}}
				variant="outline"
				spacing={2}
				className="flex w-full flex-wrap"
				aria-label="Playback speed"
			>
				{SPEEDS.map((s) => (
					<ToggleGroupItem
						key={s}
						value={String(s)}
						className="h-11 gap-1.5 px-3 text-[0.9375rem] tabular-nums aria-pressed:border-2 aria-pressed:border-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
					>
						{player.speed === s && <Check className="size-4" aria-hidden="true" />}
						{s}×
					</ToggleGroupItem>
				))}
			</ToggleGroup>
		</section>
	);
}
