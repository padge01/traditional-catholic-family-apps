import { Check, Repeat, Repeat1, ArrowRightToLine } from 'lucide-react';
import { usePlayer } from '~/audio/player';
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group';
import type { Repeat as RepeatMode } from '~/lib/queue';

const MODES: { value: RepeatMode; label: string; icon: typeof Repeat }[] = [
	{ value: 'all', label: 'Repeat all', icon: Repeat },
	{ value: 'one', label: 'Repeat one', icon: Repeat1 },
	{ value: 'off', label: 'Play once', icon: ArrowRightToLine }
];

/** How the music goes on: round all of it, the same piece again, or once through. Marked by a tick, not shade alone. */
export function RepeatChooser() {
	const player = usePlayer();
	return (
		<ToggleGroup
			value={[player.repeat]}
			onValueChange={(v) => {
				const next = v[0] as RepeatMode | undefined;
				if (next) player.setRepeat(next);
			}}
			variant="outline"
			spacing={2}
			className="flex w-full flex-wrap"
			aria-label="Repeat"
		>
			{MODES.map((m) => (
				<ToggleGroupItem
					key={m.value}
					value={m.value}
					className="h-11 gap-1.5 px-3 text-[0.9375rem] aria-pressed:border-2 aria-pressed:border-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
				>
					{player.repeat === m.value ? <Check className="size-4" aria-hidden="true" /> : <m.icon className="size-4" aria-hidden="true" />}
					{m.label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}
