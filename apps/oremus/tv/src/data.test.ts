import { beforeEach, describe, expect, it, vi } from 'vitest';

const content = vi.hoisted(() => ({
	loadDay: vi.fn(),
	loadPicture: vi.fn(),
	loadStory: vi.fn(),
	loadMass: vi.fn(),
	loadMonth: vi.fn()
}));

vi.mock('./content', () => ({
	...content,
	shiftIso: (iso: string, days: number) => (iso === '2026-12-17' && days === 1 ? '2026-12-18' : iso)
}));
vi.mock('@oremus/content/readings', () => ({ gospelOf: () => 'gospel', collectOf: () => 'collect' }));

const { loadToday } = await import('./data');

const day = { date: '2026-12-17', picture: 'p', mass: 'm', feast: 'Feria', season: 'adv' };

describe('loadToday', () => {
	beforeEach(() => {
		vi.resetAllMocks();
		content.loadDay.mockImplementation(async (iso: string) => (iso === day.date ? day : { ...day, date: iso }));
	});

	it('keeps the day when its picture, story, Mass and tomorrow all fail', async () => {
		for (const load of [content.loadPicture, content.loadStory, content.loadMass]) load.mockRejectedValue(new Error('offline'));
		content.loadDay.mockImplementation(async (iso: string) => {
			if (iso === day.date) return day;
			throw new Error('offline');
		});
		const page = await loadToday(day.date);
		expect(page).toMatchObject({ day, art: undefined, story: undefined, mass: undefined, next: undefined });
	});

	it('returns every part that loads, with the Gospel and Collect from the Mass', async () => {
		content.loadPicture.mockResolvedValue({ file: 'a.jpg' });
		content.loadStory.mockResolvedValue('A story');
		content.loadMass.mockResolvedValue({ id: 'm' });
		const page = await loadToday(day.date);
		expect(page).toMatchObject({ art: { file: 'a.jpg' }, story: 'A story', gospel: 'gospel', collect: 'collect', next: { date: '2026-12-18' } });
	});

	it('fails when the calendar has no entry for the day', async () => {
		content.loadDay.mockResolvedValue(undefined);
		await expect(loadToday('2041-01-01')).rejects.toThrow('No calendar entry');
	});
});
