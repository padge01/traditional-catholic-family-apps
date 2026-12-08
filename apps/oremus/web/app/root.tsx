import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router';
import type { Route } from './+types/root';
import { Notice } from '~/components/notice';
import { SiteHeader } from '~/components/site-header';
import { ChantProvider } from '~/lib/chant';
import { day } from '~/lib/content';
import { dateFrom } from '~/lib/dates';
import './app.css';

// Dark follows the device until someone picks one (site-header's theme button), and is set before first paint.
const THEME = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export function Layout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<script dangerouslySetInnerHTML={{ __html: THEME }} />
				<Meta />
				<Links />
			</head>
			<body className="min-h-dvh antialiased">
				<ChantProvider>{children}</ChantProvider>
				<ScrollRestoration />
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

export default function App({ loaderData }: Route.ComponentProps) {
	return (
		<>
			<SiteHeader date={loaderData.date} day={loaderData.day} />
			<Outlet />
		</>
	);
}

/** Before the first day has loaded: the header's frame, so the page never opens blank. */
export function HydrateFallback() {
	return <SiteHeader loading />;
}

/** A day or page Oremus does not have: still the header, so every section and today are a press away. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
	const missing = isRouteErrorResponse(error) && error.status === 404;
	return (
		<>
			<SiteHeader />
			{missing ? (
				<Notice title="Not found" text="That page or day is not in Oremus. It keeps the days from 2026 to 2040." />
			) : (
				<Notice title="Something went wrong" text="Please reload the page." />
			)}
		</>
	);
}
