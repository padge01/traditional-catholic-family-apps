import { useEffect } from 'react';
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts } from 'react-router';
import type { Route } from './+types/root';
import { Notice } from '~/components/notice';
import { SiteHeader } from '~/components/site-header';
import { ChantProvider } from '~/lib/chant';
import { day } from '~/lib/content';
import { dateFrom } from '~/lib/dates';
import { PAGE_ID, usePageScroll } from '~/lib/page-scroll';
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
				{/* From a phone's home screen, an app of its own: the status bar keeps its own place above the page. */}
				<meta name="mobile-web-app-capable" content="yes" />
				<meta name="apple-mobile-web-app-capable" content="yes" />
				<meta name="apple-mobile-web-app-status-bar-style" content="default" />
				<meta name="apple-mobile-web-app-title" content="Oremus" />
				<link rel="manifest" href="/manifest.webmanifest" />
				<link rel="icon" type="image/png" href="/icon-192.png" />
				<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
				<script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
				<Meta />
				<Links />
			</head>
			<body className="h-dvh overflow-hidden antialiased">
				<ChantProvider>{children}</ChantProvider>
				<Scripts />
			</body>
		</html>
	);
}

export const meta: Route.MetaFunction = () => [{ title: 'Oremus' }, { name: 'description', content: 'Traditional Catholic family prayer for each day of the 1962 calendar.' }];

/** The day in the address (or today), for the header every page shares. */
export async function clientLoader({ request }: Route.ClientLoaderArgs) {
	const date = dateFrom(new URL(request.url));
	const found = await day(date);
	if (!found) throw new Response('Not found', { status: 404 });
	return { date, day: found };
}

/**
 * The page's frame: the window never scrolls, the page scrolls inside it (see lib/page-scroll.ts). On an iPhone, a page
 * that scrolls the window is blurred where it passes under the status bar; inside its frame the header sits clear of it.
 * It takes focus whenever nothing else has it, so the keys that scroll a page (Space, Page Down, the arrows) still do.
 */
function Frame({ children }: { children: React.ReactNode }) {
	return (
		<div id={PAGE_ID} tabIndex={-1} className="h-dvh overflow-y-auto overscroll-y-contain outline-none">
			{children}
		</div>
	);
}

/**
 * The offline worker, in a built site: it keeps the app and the days already read, checks for a new version whenever
 * the app is opened again, and reloads once when one takes over, so a phone never stays on an old Oremus.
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

export default function App({ loaderData }: Route.ComponentProps) {
	useServiceWorker();
	usePageScroll();
	return (
		<Frame>
			<SiteHeader date={loaderData.date} day={loaderData.day} />
			<Outlet />
		</Frame>
	);
}

/** Before the first day has loaded: the header's frame, so the page never opens blank. */
export function HydrateFallback() {
	return (
		<Frame>
			<SiteHeader loading />
		</Frame>
	);
}

/** A day or page Oremus does not have: still the header, so every section and today are a press away. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	useServiceWorker();
	const missing = isRouteErrorResponse(error) && error.status === 404;
	return (
		<Frame>
			<SiteHeader />
			{missing ? (
				<Notice title="Not found" text="That page or day is not in Oremus. It keeps the days from 2026 to 2040." />
			) : (
				<Notice title="Something went wrong" text="Please reload the page." />
			)}
		</Frame>
	);
}
