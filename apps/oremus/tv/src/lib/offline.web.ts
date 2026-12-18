import { loadFullMass } from '@oremus/content/full-mass';
import { loadOffice } from '@oremus/content/office';
import { useEffect, useState } from 'react';
import { dayMediaUri, loadDay, loadMass, loadPicture, shiftIso, todayIso } from '../content';
import { bundledAssetUri, readBundledJson } from './bundled-assets';

export type OfflineState = 'preparing' | 'ready' | 'unavailable';

const BASE = `${process.env.EXPO_BASE_URL ?? ''}/`;

async function savePicture(id: string) {
	const art = await loadPicture(id);
	if (!art) return;
	const path = dayMediaUri(art.file);
	const cache = await caches.open('oremus-pictures');
	if (await cache.match(path)) return;
	const response = await fetch(path);
	if (response.ok && response.headers.get('content-type')?.startsWith('image/')) await cache.put(path, response);
}

/**
 * The worker keeps the app, the calendar and the prayer book. Today and tomorrow, and the day open, are saved here
 * too: the Office, the full Mass, the propers and the day's picture, so a phone without the network can still pray them.
 */
async function prepare(date: string) {
	const registration = await navigator.serviceWorker.getRegistration(BASE);
	if (!registration?.active) await navigator.serviceWorker.register(`${BASE}sw.js`, { scope: BASE });
	else if (navigator.onLine) void registration.update().catch(() => {});
	await navigator.serviceWorker.ready;
	const [books, missal] = await Promise.all([caches.open('oremus-books'), caches.open('oremus-missal')]);
	const saved = new Map<string, Promise<unknown>>();
	function saveBook(path: string) {
		let pending = saved.get(path);
		if (!pending) {
			pending = readBundledJson(path).then(async (data) => {
				await books.put(bundledAssetUri(path), Response.json(data));
				return data;
			});
			saved.set(path, pending);
		}
		return pending;
	}
	async function saveDay(target: string) {
		const day = await loadDay(target);
		if (!day) return;
		if (day.picture) void savePicture(day.picture).catch(() => {});
		if (!(await loadOffice(target, 'lauds', saveBook))) throw new Error('Missing Office');
		if (!day.mass) return;
		if (!(await loadFullMass(target, saveBook))) throw new Error('Missing full Mass');
		const path = bundledAssetUri(`content/missal/${day.mass}.json`);
		const text = await loadMass(day.mass);
		if (!text) throw new Error('Missing Mass');
		if (!(await missal.match(path))) await missal.put(path, Response.json(text));
	}
	const now = todayIso();
	const tomorrow = shiftIso(now, 1);
	if (date !== now && date !== tomorrow) void saveDay(date).catch(() => {});
	await Promise.all([saveDay(now), saveDay(tomorrow)]);
}

/** Whether the days are saved for use without the network. The page's root element carries it as data-offline. */
export function useOffline(date: string): OfflineState {
	const [status, setStatus] = useState<OfflineState>('preparing');
	useEffect(() => {
		if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator) || !('caches' in window)) {
			setStatus('unavailable');
			return;
		}
		let attempt = 0;
		let timeout: number;
		function start() {
			const current = ++attempt;
			clearTimeout(timeout);
			timeout = window.setTimeout(() => setStatus('unavailable'), 30000);
			setStatus('preparing');
			function finish(result: OfflineState) {
				if (current !== attempt) return;
				clearTimeout(timeout);
				setStatus(result);
			}
			prepare(date).then(() => finish('ready'), () => finish('unavailable'));
		}
		start();
		window.addEventListener('online', start);
		return () => {
			attempt++;
			clearTimeout(timeout);
			window.removeEventListener('online', start);
		};
	}, [date]);
	useEffect(() => {
		document.documentElement.dataset.offline = status;
	}, [status]);
	return status;
}
