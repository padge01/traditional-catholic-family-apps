import { init, track } from '@plausible-analytics/tracker';

const domain = 'traditionathome.com';
const origin = 'https://' + domain;

// A document load counts once. React Router navigation and prayer progress stay on the device.
function countVisit() {
	if (location.origin !== origin || window.top !== window || !navigator.onLine ||
		navigator.doNotTrack === '1' || ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)) return;

	const path = location.pathname.startsWith('/oremus/') ? '/oremus/' : location.pathname;
	if (!['/', '/install/oremus/', '/oremus/'].includes(path)) return;
	const source = document.referrer && new URL(document.referrer);
	const referrer = source && /^https?:$/.test(source.protocol) && source.origin !== origin ? source.origin : null;

	init({
		domain,
		endpoint: import.meta.env.VITE_PLAUSIBLE_EVENT_URL,
		autoCapturePageviews: false,
		// Strip paths from referrals and never send a prayer URL, date, query, fragment or click target.
		transformRequest: ({ n, v }) => ({ n, v, d: domain, u: origin + path, r: referrer })
	});
	track('pageview', {});

	if (path === '/oremus/') {
		window.addEventListener('appinstalled', () => track('Oremus web install', {}), { once: true });
	}

	const demo = document.querySelector<HTMLVideoElement>('#demo');
	if (demo) {
		let playing = false;
		demo.addEventListener('playing', () => {
			if (!playing) track('Demo started', {});
			playing = true;
		});
		demo.addEventListener('ended', () => {
			if (playing) track('Demo finished', {});
			playing = false;
		});
		demo.addEventListener('emptied', () => { playing = false; });
	}
	document.querySelector('a[href$="/oremus.apk"]')?.addEventListener('click', () => track('Android TV download click', {}));
	document.querySelector('a[href$="/oremus-roku.zip"]')?.addEventListener('click', () => track('Roku download click', {}));
}

countVisit();
