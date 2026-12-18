import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';
import PAPER from '../paper.json';
import { THEME_KEY, WEBSITE_THEME_KEY } from '../theme';

/**
 * Before first paint: evening follows the device until someone picks one (here or on the old website), and the status
 * bar matches the paper. The `dark` class is what the styles and the app's colour scheme both start from.
 */
const THEME_SCRIPT = `try{var s=localStorage,t=s.getItem('${THEME_KEY}')||s.getItem('${WEBSITE_THEME_KEY}');` +
	`var d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);` +
	`if(d)document.documentElement.classList.add('dark');` +
	`var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',d?'${PAPER.evening}':'${PAPER.day}')}catch(e){}`;

export default function Document({ children }: PropsWithChildren) {
	const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
	const base = process.env.EXPO_BASE_URL ?? '';
	return (
		<html lang="en" {...htmlAttributes}>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
				<title>Oremus</title>
				<meta name="description" content="Traditional Catholic family prayer for each day of the 1962 calendar." />
				<meta property="og:title" content="Oremus" />
				<meta property="og:description" content="Traditional Catholic family prayer, the Rosary, the Mass and all eight hours of the Divine Office." />
				<meta name="color-scheme" content="light dark" />
				<meta name="theme-color" content={PAPER.day} />
				{/* From a phone's home screen, an app of its own. */}
				<meta name="mobile-web-app-capable" content="yes" />
				<meta name="apple-mobile-web-app-capable" content="yes" />
				<meta name="apple-mobile-web-app-status-bar-style" content="default" />
				<meta name="apple-mobile-web-app-title" content="Oremus" />
				<link rel="manifest" href={`${base}/manifest.webmanifest`} />
				<link rel="icon" href={`${base}/favicon.ico`} />
				<link rel="icon" type="image/png" href={`${base}/icon-192.png`} />
				<link rel="apple-touch-icon" href={`${base}/apple-touch-icon.png`} />
				<script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
				<ScrollViewStyleReset />
				{headNodes}
			</head>
			<body {...bodyAttributes}>{children}{bodyNodes}</body>
		</html>
	);
}
