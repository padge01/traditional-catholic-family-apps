/**
 * Every URL an app writes ('/media/art/x.jpg', '/api/place', '/rosary?tv') goes through url(), so
 * the same code works at the site root (Jess, the APK, the desktop app) and under a sub-path
 * (BASE_PATH, a GitHub Pages project site). It works the same on the server and in the browser, so
 * URLs built in a load function are right on every page.
 */
const base: string = import.meta.env.VITE_BASE_PATH ?? '';

export function url(path: string): string {
	return base + path;
}
