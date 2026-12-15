import { afterEach, describe, expect, it, vi } from 'vitest';
import { validIso } from './content';
import { openDate, watchLocalDay } from './local-day';

const listeners = new Set<(state: string) => void>();
vi.mock('react-native', () => ({
	AppState: {
		addEventListener: (event: string, listener: (state: string) => void) => {
			expect(event).toBe('change');
			listeners.add(listener);
			return { remove: () => listeners.delete(listener) };
		}
	}
}));

afterEach(() => {
	listeners.clear();
	vi.useRealTimers();
});

describe('TV local day', () => {
	it('follows local midnight, including short and long days, and cleans up', () => {
		for (const month of [2, 10]) {
			const start = new Date(2026, month, month === 2 ? 8 : 1);
			const end = new Date(2026, month, start.getDate() + 1);
			vi.useFakeTimers({ now: start });
			const update = vi.fn();
			const stop = watchLocalDay('Today', update);
			vi.advanceTimersByTime(end.getTime() - start.getTime() - 1);
			expect(update).toHaveBeenCalledTimes(1);
			vi.advanceTimersByTime(1);
			expect(update).toHaveBeenLastCalledWith(month === 2 ? '2026-03-09' : '2026-11-02');
			expect(vi.getTimerCount()).toBe(1);
			stop?.();
			expect(vi.getTimerCount()).toBe(0);
			expect(listeners.size).toBe(0);
			vi.useRealTimers();
		}
	});

	it('catches up after a sleeping TV resumes, then resets the midnight timer', () => {
		vi.useFakeTimers({ now: new Date(2026, 11, 31, 19) });
		const update = vi.fn();
		const stop = watchLocalDay('Calendar', update);
		listeners.forEach((listener) => listener('background'));
		expect(vi.getTimerCount()).toBe(0);
		vi.setSystemTime(new Date(2027, 0, 3, 23, 59, 59));
		listeners.forEach((listener) => listener('active'));
		expect(update).toHaveBeenLastCalledWith('2027-01-03');
		vi.advanceTimersByTime(1000);
		expect(update).toHaveBeenLastCalledWith('2027-01-04');
		stop?.();
	});

	it.each(['Rosary', 'Mass', 'Office', 'Prayers', 'JesseTree'] as const)('leaves %s alone until returning to Today', (route) => {
		vi.useFakeTimers({ now: new Date(2026, 11, 7, 23, 59, 59) });
		const update = vi.fn();
		watchLocalDay(route, update);
		vi.advanceTimersByTime(1000);
		listeners.forEach((listener) => listener('active'));
		expect(update).not.toHaveBeenCalled();
		const stop = watchLocalDay('Today', update);
		expect(update).toHaveBeenCalledWith('2026-12-08');
		stop?.();
	});

	it('keeps an explicit date pinned even when the clock passes through it', () => {
		const chosen = validIso('2028-02-29');
		for (const today of ['2028-02-28', '2028-02-29', '2028-03-01']) {
			expect(openDate(chosen, today)).toBe('2028-02-29');
			expect(openDate(null, today)).toBe(today);
		}
	});

	it('follows today for absent or invalid URLs and stays inside the bundled calendar', () => {
		for (const raw of [null, '2026-02-29', '2026-1-01', '2041-01-01']) {
			expect(openDate(validIso(raw), '2026-03-01')).toBe('2026-03-01');
		}
		expect(openDate(null, '2025-12-31')).toBe('2026-01-01');
		expect(openDate(null, '2041-01-01')).toBe('2040-12-31');
	});
});
