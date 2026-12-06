import { useEffect, useRef } from 'react';
import { isRouteErrorResponse, Link, Links, Meta, Outlet, Scripts, useLocation } from 'react-router';
import type { Route } from './+types/root';
import { AudioPlayerProvider } from '~/audio/player';
import { Notice } from '~/components/notice';
import { MiniPlayer } from '~/components/player/mini-player';
import { SiteHeader } from '~/components/site-header';
import { Button, buttonVariants } from '~/components/ui/button';
import { ScrollArea } from '~/components/ui/scroll-area';
import { PAPER, THEME_SCRIPT } from '~/lib/theme';
import './app.css';

export function Layout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<meta name="color-scheme" content="light dark" />
				<meta name="theme-color" content={PAPER.day} />
				<meta name="mobile-web-app-capable" content="yes" />
				<meta name="apple-mobile-web-app-capable" content="yes" />
				<meta name="apple-mobile-web-app-status-bar-style" content="default" />
				<meta name="apple-mobile-web-app-title" content="Storybook" />
				<link rel="manifest" href="/manifest.webmanifest" />
				<link rel="icon" type="image/png" href="/icon-192.png?v=3" />
				<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
				<script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
				<Meta />
				<Links />
			</head>
			<body className="h-dvh overflow-hidden antialiased">
				{children}
				<Scripts />
			</body>
		</html>
	);
}

export const meta: Route.MetaFunction = () => [
	{ title: 'Storybook' },
	{ name: 'description', content: 'Picture books read aloud with each word lit as it is read, with audiobooks and calm music.' }
];

/**
 * The offline worker: keeps the app and the library's lists, checks for updates when reopened, and reloads once when
 * a new deploy takes control so installed phones never stay stuck on an old build.
 */
function useServiceWorker() {
	useEffect(() => {
		if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
		const hadController = Boolean(navigator.serviceWorker.controller);
		let reloaded = false;
		const onController = () => {
			if (!hadController || reloaded) return;
			reloaded = true;
			window.location.reload();
		};
		navigator.serviceWorker.addEventListener('controllerchange', onController);
		let onVisible: (() => void) | undefined;
		import('virtual:pwa-register').then(({ registerSW }) =>
			registerSW({
				immediate: true,
				onRegisteredSW(_url, reg) {
					if (!reg) return;
					onVisible = () => {
						if (document.visibilityState === 'visible') reg.update().catch(() => {});
					};
					document.addEventListener('visibilitychange', onVisible);
				}
			})
		);
		return () => {
			navigator.serviceWorker.removeEventListener('controllerchange', onController);
			if (onVisible) document.removeEventListener('visibilitychange', onVisible);
		};
	}, []);
}

/**
 * The fixed app frame: a non-scrolling header at top, a Base UI ScrollArea in the middle, and the docked mini-player
 * at the foot. Keeping window non-scrolling avoids iOS Safari's top scroll-edge blur overlapping the header.
 */
function AppFrame({ children }: { children: React.ReactNode }) {
	const { pathname } = useLocation();
	const viewportRef = useRef<HTMLDivElement>(null);
	const isReader = pathname.startsWith('/book/');
	useEffect(() => {
		viewportRef.current?.scrollTo({ top: 0 });
	}, [pathname]);
	return (
		<div className="flex h-dvh flex-col overflow-hidden bg-paper">
			<SiteHeader />
			{isReader ? (
				<div className="min-h-0 flex-1 overflow-hidden">{children}</div>
			) : (
				<ScrollArea viewportRef={viewportRef} className="min-h-0 flex-1">
					{children}
				</ScrollArea>
			)}
			<MiniPlayer />
		</div>
	);
}

/** Every page: the header, the scrolling page, and the player that outlives them all. */
export default function App() {
	useServiceWorker();
	return (
		<AudioPlayerProvider>
			<AppFrame>
				<Outlet />
			</AppFrame>
		</AudioPlayerProvider>
	);
}

/** Before the library has loaded: the header inside the app frame, so nothing shifts when the library arrives. */
export function HydrateFallback() {
	return (
		<div className="flex h-dvh flex-col overflow-hidden bg-paper">
			<SiteHeader />
		</div>
	);
}

/** A page or book that is not here: still the header, and still checks for a newer service worker so errors self-heal. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	useServiceWorker();
	const status = isRouteErrorResponse(error) ? error.status : 0;
	const noLibrary = isRouteErrorResponse(error) && error.statusText === 'No library';
	const reload = async () => {
		try {
			const regs = await navigator.serviceWorker?.getRegistrations();
			await Promise.all((regs ?? []).map((r) => r.update()));
		} catch {
			/* reload anyway */
		}
		window.location.reload();
	};
	return (
		<AudioPlayerProvider>
			<AppFrame>
				{noLibrary ? (
					<Notice title="No books yet" text="This Storybook has no library built. Add a media folder and run pnpm storybook:content." />
				) : status === 404 ? (
					<Notice title="Not found" text="That page or book is not in this Storybook.">
						<Link to="/" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
							Back to the books
						</Link>
					</Notice>
				) : (
					<Notice title="Something went wrong" text="Please reload the page.">
						<Button variant="outline" size="lg" onClick={reload}>
							Reload
						</Button>
					</Notice>
				)}
			</AppFrame>
		</AudioPlayerProvider>
	);
}
