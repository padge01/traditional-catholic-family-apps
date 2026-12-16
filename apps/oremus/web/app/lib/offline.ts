import { useEffect, useState } from 'react';
import { useLocation, useRevalidator } from 'react-router';
import { loadOffice } from '@oremus/content/office';
import { loadFullMass } from '@oremus/content/full-mass';
import { day, mass, picture, readBook } from './content';
import { dateFrom, shift, today } from './dates';

export type OfflineState = 'preparing' | 'ready' | 'unavailable';

async function savePicture(id: string) {
	const art = await picture(id);
	if (!art) return;
	const path = `${import.meta.env.BASE_URL}media/${art.file}`;
	const cache = await caches.open('oremus-pictures');
	if (await cache.match(path)) return;
	const response = await fetch(path);
	if (response.ok && response.headers.get('content-type')?.startsWith('image/')) await cache.put(path, response);
}

async function prepare(date: string) {
	const registration = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL);
	if (!registration?.active) await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL });
	else if (navigator.onLine) void registration.update().catch(() => {});
	await navigator.serviceWorker.ready;
	const cache = await caches.open('oremus-missal');
	const books = await caches.open('oremus-books');
	const saved = new Map<string, Promise<unknown>>();
	function saveBook(path: string) {
		let pending = saved.get(path);
		if (!pending) {
			pending = readBook(path).then(async data => {
				await books.put(`${import.meta.env.BASE_URL}${path}`, Response.json(data));
				return data;
			});
			saved.set(path, pending);
		}
		return pending;
	}
	const now = today();
	async function saveDay(target: string) {
		const entry = await day(target);
		if (!entry) return;
		if (entry.picture) void savePicture(entry.picture).catch(() => {});
		if (!(await loadOffice(target, 'lauds', saveBook))) throw new Error('Missing Office');
		if (!entry.mass) return;
		if (!(await loadFullMass(target, saveBook))) throw new Error('Missing full Mass');
		const path = `${import.meta.env.BASE_URL}content/missal/${entry.mass}.json`;
		const text = await mass(entry.mass);
		if (!text) throw new Error('Missing Mass');
		if (!(await cache.match(path))) await cache.put(path, Response.json(text));
	}
	const tomorrow = shift(now, 1);
	if (date !== now && date !== tomorrow) void saveDay(date).catch(() => {});
	await Promise.all([saveDay(now), saveDay(tomorrow)]);
}

export function useOffline(date: string) {
	const [status, setStatus] = useState<OfflineState>('preparing');
	useEffect(() => {
		if (!import.meta.env.PROD || !('serviceWorker' in navigator) || !('caches' in window)) {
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
	return status;
}

export function useLocalDay(date: string) {
	const { pathname, search } = useLocation();
	const { revalidate } = useRevalidator();
	useEffect(() => {
		if (!['/', '/calendar', '/about'].includes(pathname)) return;
		let timer: number;
		function checkDate() {
			clearTimeout(timer);
			if (document.hidden) return;
			if (dateFrom(new URL(window.location.href)) !== date) void revalidate();
			const now = new Date();
			const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
			timer = window.setTimeout(checkDate, midnight.getTime() - now.getTime());
		}
		checkDate();
		document.addEventListener('visibilitychange', checkDate);
		window.addEventListener('pageshow', checkDate);
		window.addEventListener('focus', checkDate);
		return () => {
			clearTimeout(timer);
			document.removeEventListener('visibilitychange', checkDate);
			window.removeEventListener('pageshow', checkDate);
			window.removeEventListener('focus', checkDate);
		};
	}, [pathname, search, date, revalidate]);
}
