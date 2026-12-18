/**
 * Serves build/pages on loopback the way GitHub Pages serves the site at traditionathome.com, for the checks: a folder's
 * index.html (and a redirect from a folder's address without its final slash), the 404 page with status 404 for anything else, byte ranges, `Cache-Control: max-age=600` and
 * `Access-Control-Allow-Origin: *` on every response, no other rewrites.
 *
 *   node pages/serve.mjs [--port 5393] [--root build/pages] [--base /]
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const TYPES = {
	'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
	'.md': 'text/markdown; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
	'.ico': 'image/x-icon', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.zip': 'application/zip'
};

export function pagesServer(root, base = '/') {
	const site = resolve(root);
	return createServer((request, response) => {
		const headers = { 'Cache-Control': 'max-age=600', 'Access-Control-Allow-Origin': '*' };
		const send = (status, path, extra = {}) => {
			const type = TYPES[extname(path)] ?? 'application/octet-stream';
			const size = statSync(path).size;
			const range = status === 200 && request.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
			let start = 0;
			let end = size - 1;
			if (range && (range[1] || range[2])) {
				start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
				end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
				if (start > end || start >= size) {
					response.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}` }).end();
					return;
				}
				status = 206;
				extra['Content-Range'] = `bytes ${start}-${end}/${size}`;
			}
			response.writeHead(status, { ...headers, 'Content-Type': type, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes', ...extra });
			if (request.method === 'HEAD') response.end();
			else createReadStream(path, { start, end }).pipe(response);
		};
		const notFound = () => {
			const page = join(site, '404.html');
			if (existsSync(page)) send(404, page);
			else response.writeHead(404, headers).end('Not found');
		};
		if (request.method !== 'GET' && request.method !== 'HEAD') return response.writeHead(405, headers).end();
		let pathname, search;
		try {
			const url = new URL(request.url ?? '/', 'http://localhost');
			pathname = decodeURIComponent(url.pathname);
			search = url.search;
		} catch {
			return notFound();
		}
		// A folder asked for without its final slash moves to it, keeping the query, as Pages does.
		if (`${pathname}/` === base) return response.writeHead(301, { ...headers, Location: base + search }).end();
		if (!pathname.startsWith(base)) return response.writeHead(404, headers).end('Not found');
		// The Pages upload leaves out hidden files and folders.
		if (/\/\./.test(pathname)) return notFound();
		const file = normalize(join(site, pathname.slice(base.length)));
		if (file !== site && !file.startsWith(site + sep)) return notFound();
		const stat = existsSync(file) ? statSync(file) : undefined;
		if (stat?.isDirectory()) {
			if (!pathname.endsWith('/')) return response.writeHead(301, { ...headers, Location: `${pathname}/${search}` }).end();
			return existsSync(join(file, 'index.html')) ? send(200, join(file, 'index.html')) : notFound();
		}
		return stat?.isFile() ? send(200, file) : notFound();
	});
}

if (import.meta.main) {
	const { values } = parseArgs({ options: { port: { type: 'string', default: '5393' }, root: { type: 'string' }, base: { type: 'string', default: '/' } } });
	const root = values.root ?? join(import.meta.dirname, '../build/pages');
	if (!existsSync(join(root, 'index.html'))) throw new Error(`Build the site first (pnpm pages:build): ${root}`);
	pagesServer(root, values.base).listen(Number(values.port), '127.0.0.1', () => {
		console.log(`GitHub Pages stand-in: http://127.0.0.1:${values.port}${values.base}`);
	});
}
