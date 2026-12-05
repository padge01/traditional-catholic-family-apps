/** The sleep timer: playback stops after some minutes, or at the end of the chapter or piece playing. */

export type SleepChoice = 'off' | '15' | '30' | '45' | 'end';
export type Sleep = { kind: 'off' } | { kind: 'minutes'; minutes: number; endsAt: number } | { kind: 'end' };

export const SLEEP_CHOICES: SleepChoice[] = ['off', '15', '30', '45', 'end'];

/** The timer for a choice, set at `now` (milliseconds). */
export function startSleep(choice: SleepChoice, now: number): Sleep {
	if (choice === 'off') return { kind: 'off' };
	if (choice === 'end') return { kind: 'end' };
	const minutes = Number(choice);
	return { kind: 'minutes', minutes, endsAt: now + minutes * 60_000 };
}

/** Which choice a timer came from, for the chooser. */
export function choiceOf(sleep: Sleep): SleepChoice {
	return sleep.kind === 'minutes' ? (String(sleep.minutes) as SleepChoice) : sleep.kind;
}

/** Seconds left on a timer of minutes (0 once run out); null for any other timer. */
export function secondsLeft(sleep: Sleep, now: number): number | null {
	return sleep.kind === 'minutes' ? Math.max(0, Math.ceil((sleep.endsAt - now) / 1000)) : null;
}

/** Whether a timer of minutes has run out at `now`. */
export function runOut(sleep: Sleep, now: number): boolean {
	return sleep.kind === 'minutes' && now >= sleep.endsAt;
}
