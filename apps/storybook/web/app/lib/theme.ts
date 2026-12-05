/**
 * Day or evening pages. The page colours themselves are tokens in app.css; these two are the same paper for what sits
 * outside the page (the phone's status bar, the home-screen app's splash), which cannot read the tokens.
 */
export const PAPER = { day: '#efe4c8', evening: '#1c1220' } as const;

const KEY = 'storybook:theme';

/** Runs before first paint: evening follows the device until someone picks one. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem('${KEY}');var d=t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');document.documentElement.style.colorScheme=d?'dark':'light';var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',d?'${PAPER.evening}':'${PAPER.day}')}catch(e){}`;

export function isEvening(): boolean {
	return document.documentElement.classList.contains('dark');
}

export function setEvening(evening: boolean): void {
	document.documentElement.classList.toggle('dark', evening);
	document.documentElement.style.colorScheme = evening ? 'dark' : 'light';
	document.querySelector('meta[name=theme-color]')?.setAttribute('content', evening ? PAPER.evening : PAPER.day);
	try {
		localStorage.setItem(KEY, evening ? 'dark' : 'light');
	} catch {
		/* not remembered */
	}
}
