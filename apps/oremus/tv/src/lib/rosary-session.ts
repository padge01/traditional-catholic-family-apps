import { Platform } from 'react-native';
import * as v from 'valibot';
import type { Positions } from './use-rosary';

const index = v.optional(v.pipe(v.number(), v.integer(), v.minValue(0)));
const session = v.object({
	set: v.picklist(['joyful', 'sorrowful', 'glorious']),
	positions: v.object({ joyful: index, sorrowful: index, glorious: index })
});
type Session = { set: v.InferOutput<typeof session>['set']; positions: Positions };
const memory = new Map<string, Session>();

/** Progress lasts for this browser tab or native app session, separately for each day. */
export function savedRosary(date: string) {
	if (Platform.OS === 'web') {
		try {
			const result = v.safeParse(session, JSON.parse(sessionStorage.getItem('oremus.rosary.' + date) ?? 'null'));
			if (result.success) return result.output;
		} catch { /* Storage may be disabled. */ }
	}
	return memory.get(date);
}

export function saveRosary(date: string, value: Session) {
	memory.set(date, value);
	if (Platform.OS === 'web') {
		try { sessionStorage.setItem('oremus.rosary.' + date, JSON.stringify(value)); } catch { /* Keep the in-memory copy. */ }
	}
}
