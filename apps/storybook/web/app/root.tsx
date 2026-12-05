import { useEffect } from 'react';
import { isRouteErrorResponse, Link, Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router';
import type { Route } from './+types/root';
import { AudioPlayerProvider } from '~/audio/player';
import { Notice } from '~/components/notice';
import { MiniPlayer } from '~/components/player/mini-player';
import { SiteHeader } from '~/components/site-header';
import { buttonVariants } from '~/components/ui/button';
import { PAPER, THEME_SCRIPT } from '~/lib/theme';
import './app.css';

export function Layout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
				<meta name="theme-color" content={PAPER.day} />
				{/* Opened from the home screen, it is an app of its own, the page running under the status bar. */}
				<meta name="mobile-web-app-capable" content="yes" />
				<meta name="apple-mobile-web-app-capable" content="yes" />
				<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
				<meta name="apple-mobile-web-app-title" content="Storybook" />
				<link rel="manifest" href="/manifest.webmanifest" />
				<link rel="icon" href="/favicon.ico" sizes="48x48" />
				<link rel="icon" href="/icon.svg" type="image/svg+xml" />
				<link rel="apple-touch-icon" href="/apple-touch-icon-180x180.png" />
				<script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
				<Meta />
				<Links />
			</head>
			<body className="min-h-dvh antialiased">
				{children}
				<ScrollRestoration />
				<Scripts />
			</body>
		</html>
	);
}

export const meta: Route.MetaFunction = () => [
	{ title: 'Storybook' },
	{ name: 'description', content: 'Picture books read aloud with each word lit as it is read, with audiobooks and calm music.' }
];

/** The offline worker: keeps the app and the library's lists, so it opens without the network (production builds only). */
function useServiceWorker() {
	useEffect(() => {
		if (!import.meta.env.PROD) return;
		import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
	}, []);
}

/** Every page: the header, the page, and the player that outlives them all. */
export default function App() {
	useServiceWorker();
	return (
		<AudioPlayerProvider>
			<SiteHeader />
			<Outlet />
			<MiniPlayer />
		</AudioPlayerProvider>
	);
}

/** Before the library has loaded: the header, so the page never opens blank and nothing moves when it arrives. */
export function HydrateFallback() {
	return <SiteHeader />;
}

/** A page or book that is not here: still the header, so the shelves are a press away. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	const status = isRouteErrorResponse(error) ? error.status : 0;
	const noLibrary = isRouteErrorResponse(error) && error.statusText === 'No library';
	return (
		<AudioPlayerProvider>
			<SiteHeader />
			{noLibrary ? (
				<Notice title="No books yet" text="This Storybook has no library built. Add a media folder and run pnpm storybook:content." />
			) : status === 404 ? (
				<Notice title="Not found" text="That page or book is not in this Storybook.">
					<Link to="/" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
						Back to the books
					</Link>
				</Notice>
			) : (
				<Notice title="Something went wrong" text="Please reload the page." />
			)}
		</AudioPlayerProvider>
	);
}
