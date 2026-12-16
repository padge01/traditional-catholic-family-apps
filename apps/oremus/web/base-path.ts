/**
 * Where the built site is served: `/` by default (a home server, the Docker image), or a folder of a larger site such
 * as `/traditional-catholic-family-apps/oremus/` on GitHub Pages. Set OREMUS_BASE_PATH when building; the pages, the
 * worker, the app manifest and every address the app requests follow it.
 */
export function basePath(value = process.env.OREMUS_BASE_PATH) {
	const base = value || '/';
	if (!/^\/(?:[\w-]+\/)*$/.test(base)) {
		throw new Error('OREMUS_BASE_PATH must start and end with "/", such as /traditional-catholic-family-apps/oremus/');
	}
	return base;
}

/** The base path written for a regular expression. */
export const escapeBase = (base: string) => base.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
