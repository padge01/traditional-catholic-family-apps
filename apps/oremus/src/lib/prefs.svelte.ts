import { validOrdoLang, type OrdoLang } from './core/extras.js';

export const prefs = $state({
	evening: false,
	latin: false,
	ordoLang: 'en' as OrdoLang,
	/** The language read beside (or instead of) Latin: the last one chosen that is not Latin. */
	vernacular: 'en' as OrdoLang,
	/** The Office page shows Latin and the vernacular together. */
	parallel: false
});

export function initPrefs() {
	if (typeof window === 'undefined') return;
	prefs.evening = document.documentElement.dataset.paper === 'evening';
	try {
		prefs.latin = localStorage.getItem('oremus:latin') === '1';
		const saved = validOrdoLang(localStorage.getItem('oremus:ordoLang'));
		prefs.ordoLang = saved ?? (prefs.latin ? 'la' : 'en');
		const vernacular = validOrdoLang(localStorage.getItem('oremus:vernacular'));
		prefs.vernacular = prefs.ordoLang !== 'la' ? prefs.ordoLang : vernacular && vernacular !== 'la' ? vernacular : 'en';
		prefs.parallel = localStorage.getItem('oremus:parallel') === '1';
	} catch {}
}

export function setEvening(on: boolean) {
	prefs.evening = on;
	if (typeof document === 'undefined') return;
	document.documentElement.dataset.paper = on ? 'evening' : 'day';
	const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
	if (meta) meta.content = on ? '#1a1612' : '#f4ede0';
	try {
		localStorage.setItem('oremus:paper', on ? 'evening' : 'day');
	} catch {}
}

export function setLatin(on: boolean) {
	prefs.latin = on;
	if (on) setOrdoLang('la');
	else if (prefs.ordoLang === 'la') setOrdoLang(prefs.vernacular);
	try {
		localStorage.setItem('oremus:latin', on ? '1' : '0');
	} catch {}
}

export function setOrdoLang(lang: OrdoLang) {
	prefs.ordoLang = lang;
	if (lang !== 'la') {
		prefs.vernacular = lang;
		try { localStorage.setItem('oremus:vernacular', lang); } catch {}
	}
	if (lang === 'la' && !prefs.latin) {
		prefs.latin = true;
		try { localStorage.setItem('oremus:latin', '1'); } catch {}
	} else if (lang === 'en' && prefs.latin) {
		prefs.latin = false;
		try { localStorage.setItem('oremus:latin', '0'); } catch {}
	}
	try {
		localStorage.setItem('oremus:ordoLang', lang);
	} catch {}
}

/** Latin beside the vernacular on the Office page (side by side on a wide screen). */
export function setParallel(on: boolean) {
	prefs.parallel = on;
	try {
		localStorage.setItem('oremus:parallel', on ? '1' : '0');
	} catch {}
}
