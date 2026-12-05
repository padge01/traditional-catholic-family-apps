import { useEffect, useState } from 'react';
import { Check, Moon } from 'lucide-react';
import { usePlayer } from '~/audio/player';
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group';
import { clock } from '~/lib/format';
import { choiceOf, secondsLeft, SLEEP_CHOICES, type SleepChoice } from '~/lib/sleep';
import { cn } from '~/lib/utils';

const LABELS: Record<SleepChoice, string> = { off: 'Off', '15': '15 min', '30': '30 min', '45': '45 min', end: 'End of chapter' };

/** The timer's state in words: the minutes left, or when it will stop. */
export function useSleepStatus(unit: 'chapter' | 'piece' = 'chapter'): string | null {
	const { sleep } = usePlayer();
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		if (sleep.kind !== 'minutes') return;
		setNow(Date.now());
		const id = window.setInterval(() => setNow(Date.now()), 1000);
		return () => window.clearInterval(id);
	}, [sleep]);
	if (sleep.kind === 'off') return null;
	if (sleep.kind === 'end') return `Stops at the end of this ${unit}`;
	return `Stops in ${clock(secondsLeft(sleep, now) ?? 0)}`;
}

/**
 * The sleep timer: off, after 15, 30 or 45 minutes, or at the end of the chapter (or piece). The chosen one is marked
 * by a tick and a border as well as its shade, and the time left is written under it.
 */
export function SleepTimer({ unit = 'chapter', className }: { unit?: 'chapter' | 'piece'; className?: string }) {
	const player = usePlayer();
	const status = useSleepStatus(unit);
	const chosen = choiceOf(player.sleep);
	return (
		<section aria-labelledby="sleep-title" className={cn('flex flex-col gap-2', className)}>
			<h2 id="sleep-title" className="flex items-center gap-2 text-base text-muted-foreground">
				<Moon className="size-4" aria-hidden="true" />
				Sleep timer
			</h2>
			<ToggleGroup
				value={[chosen]}
				onValueChange={(v) => {
					const next = v[0] as SleepChoice | undefined;
					if (next) player.setSleep(next);
				}}
				variant="outline"
				spacing={2}
				className="flex w-full flex-wrap"
				aria-label="Sleep timer"
			>
				{SLEEP_CHOICES.map((c) => (
					<ToggleGroupItem
						key={c}
						value={c}
						className="h-11 gap-1.5 px-3 text-[0.9375rem] aria-pressed:border-2 aria-pressed:border-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
					>
						{chosen === c && <Check className="size-4" aria-hidden="true" />}
						{c === 'end' ? `End of ${unit}` : LABELS[c]}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
			<p className="min-h-6 text-[0.9375rem] text-foreground tabular-nums" aria-live="polite" data-testid="sleep-status">
				{status ?? 'Plays on until you stop it'}
			</p>
		</section>
	);
}
