/**
 * A recording's cues: when each line of each step of the Rosary starts, in seconds. With them the
 * prayer room follows a recording line by line, and a tap on a bead seeks the recording to it.
 *
 * The cue files (data/rosary-cues/<voice>.json) are made by scripts/rosary-align.ts from Whisper's
 * word timestamps. A line the recording does not say is null.
 */
import type { RosarySetId } from './ordo.js';
import type { ScriptStep } from './rosaryScript.js';

/** Step id → the start of each of its lines. */
export type StepCues = Record<string, (number | null)[]>;
export interface SetCues {
	duration: number;
	steps: StepCues;
	/**
	 * What the recording adds to the script (a meditation, the prayer to Saint Michael after a decade):
	 * when it starts, and its name when it is known ('' otherwise).
	 */
	extras?: [t: number, label: string][];
	/**
	 * Only the start of each prayer is known, and that roughly (a recording Whisper could not hear
	 * line by line): the room goes from bead to bead with it, and lights no line.
	 */
	beadsOnly?: boolean;
}
export type VoiceCues = Partial<Record<RosarySetId, SetCues>>;

export interface Cue {
	t: number;
	step: number;
	/** The line being said; -1 while the recording says something of its own (see `extra`). */
	line: number;
	extra?: string;
}

/**
 * The cues of a script in time order. Cues that are missing, or that would run backwards (a bad
 * alignment), are left out, so the list always moves forward through the prayers.
 */
export function flattenCues(script: ScriptStep[], set: SetCues | undefined): Cue[] {
	const out: Cue[] = [];
	if (!set) return out;
	let last = -1;
	script.forEach((s, step) => {
		const times = set.steps[s.id];
		if (!times) return;
		for (let line = 0; line < s.lines.length; line++) {
			const t = times[line];
			if (typeof t !== 'number' || !Number.isFinite(t) || t < 0 || t <= last) continue;
			out.push({ t, step, line });
			last = t;
		}
	});
	if (!out.length) return out;
	// An added passage belongs to the step it follows: that step stays on the page, with no line lit.
	for (const [t, label] of set.extras ?? []) {
		let at = 0;
		while (at < out.length && out[at].t <= t) at++;
		if (at > 0 && out[at - 1].t === t) continue;
		const step = at > 0 ? out[at - 1].step : out[0].step;
		out.splice(at, 0, { t, step, line: -1, extra: label });
	}
	return out;
}

/** The line being said at time t: the last cue at or before it (the first cue before any is reached). */
export function cueAt(cues: Cue[], t: number): Cue | null {
	if (!cues.length) return null;
	let lo = 0;
	let hi = cues.length - 1;
	while (lo < hi) {
		const mid = (lo + hi + 1) >> 1;
		if (cues[mid].t <= t) lo = mid;
		else hi = mid - 1;
	}
	return cues[lo];
}

/** When a step starts in the recording, or null when the recording has no cue for it. */
export function stepStart(cues: Cue[], step: number): number | null {
	const c = cues.find((x) => x.step === step && x.line >= 0);
	return c ? c.t : null;
}

/**
 * Where to seek for a step: its own start, or failing that the next step the recording does have
 * (never backwards, so Next always moves on).
 */
export function seekTarget(cues: Cue[], step: number): number | null {
	const c = cues.find((x) => x.step >= step && x.line >= 0);
	return c ? c.t : null;
}

/** When a step ends: the start of the next step with a cue, or the recording's end. */
export function stepEnd(cues: Cue[], step: number, duration: number): number {
	const c = cues.find((x) => x.step > step && x.line >= 0);
	return c ? c.t : duration;
}

/**
 * Following a recording through a plan (see planSteps): given the time, where the room should be.
 * `seek` is set when the recording has moved into a step outside the plan (after one decade, the
 * next decade): the time to jump to so it carries on with the plan, or null when the plan is done.
 */
export function follow(cues: Cue[], steps: number[], t: number): { cue: Cue | null; seek?: number | null } {
	const cue = cueAt(cues, t);
	if (!cue || steps.includes(cue.step)) return { cue };
	const next = steps.find((s) => s > cue.step && stepStart(cues, s) !== null);
	if (next === undefined) return { cue: null, seek: null };
	return { cue: null, seek: stepStart(cues, next) };
}

/** m:ss, or h:mm:ss past an hour. */
export function clock(t: number): string {
	const s = Math.max(0, Math.floor(t));
	const h = Math.floor(s / 3600);
	const m = Math.floor((s % 3600) / 60);
	const ss = String(s % 60).padStart(2, '0');
	return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
