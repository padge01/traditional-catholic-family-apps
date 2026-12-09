/**
 * Day and evening pages. The page's paper colours (as in app.css, --background) also colour the phone's status bar
 * and the app's opening screen once it is on a home screen, so they are kept here where the build can read them.
 */
export const PAPER = { day: '#efe4c8', evening: '#1c1220' } as const;

const KEY = 'theme';

/** Before first paint: evening follows the device until someone picks one, and the status bar matches the paper. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem('${KEY}');var d=t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',d?'${PAPER.evening}':'${PAPER.day}')}catch(e){}`;

/** Turn to day or evening pages, and remember the choice. */
export function setEvening(evening: boolean) {
	document.documentElement.classList.toggle('dark', evening);
	document.querySelector('meta[name=theme-color]')?.setAttribute('content', evening ? PAPER.evening : PAPER.day);
	try {
		localStorage.setItem(KEY, evening ? 'dark' : 'light');
	} catch {
		/* not remembered */
	}
}

