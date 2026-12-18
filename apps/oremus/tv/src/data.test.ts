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
const books = vi.hoisted(() => ({ loadFullMass: vi.fn(), loadOffice: vi.fn(), readBundledJson: vi.fn() }));
vi.mock('@oremus/content/full-mass', () => ({ loadFullMass: books.loadFullMass }));
vi.mock('@oremus/content/office', () => ({ loadOffice: books.loadOffice }));
vi.mock('./lib/bundled-assets', () => ({ readBundledJson: books.readBundledJson }));

const { QueryClient } = await import('@tanstack/react-query');
const { loadToday, massQuery, officeQuery, readingDayQuery, retryOffice } = await import('./data');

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

describe('reader queries', () => {
	beforeEach(() => {
		vi.resetAllMocks();
		content.loadDay.mockResolvedValue(day);
	});

	it('keeps the reading day when its painting fails', async () => {
		content.loadPicture.mockRejectedValue(new Error('offline'));
		await expect(readingDayQuery(day.date).queryFn()).resolves.toEqual({ day, art: undefined });
		content.loadDay.mockResolvedValue(undefined);
		await expect(readingDayQuery('2041-01-01').queryFn()).rejects.toThrow('No calendar entry');
	});

	it('reads the propers or the full Mass, waiting for a Mass and giving null when there is none', async () => {
		content.loadMass.mockResolvedValue({ id: 'propers' });
		books.loadFullMass.mockResolvedValue(undefined);
		expect(massQuery(day.date, 'propers', undefined).enabled).toBe(false);
		await expect(massQuery(day.date, 'propers', 'm').queryFn()).resolves.toEqual({ id: 'propers' });
		expect(content.loadMass).toHaveBeenCalledWith('m');
		await expect(massQuery(day.date, 'full', 'm').queryFn()).resolves.toBeNull();
		expect(books.loadFullMass).toHaveBeenCalledWith(day.date, books.readBundledJson);
	});

	it('reads each Office file once across hours, and again after trying again', async () => {
		const client = new QueryClient();
		books.readBundledJson.mockResolvedValue({});
		books.loadOffice.mockImplementation(async (_date: string, hour: string, read: (path: string) => Promise<unknown>) => {
			await read('office/2026-12.json');
			return hour === 'none' ? undefined : { hour };
		});
		await expect(client.fetchQuery(officeQuery(client, day.date, 'lauds'))).resolves.toEqual({ hour: 'lauds' });
		await client.fetchQuery(officeQuery(client, day.date, 'vespers'));
		expect(books.readBundledJson).toHaveBeenCalledTimes(1);
		await expect(officeQuery(client, day.date, 'none' as 'lauds').queryFn()).resolves.toBeNull();
		const refetch = vi.fn();
		retryOffice(client, refetch);
		expect(refetch).toHaveBeenCalledOnce();
		await client.fetchQuery(officeQuery(client, '2026-12-19', 'lauds'));
		expect(books.readBundledJson).toHaveBeenCalledTimes(2);
	});
});
