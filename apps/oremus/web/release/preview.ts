import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
	appType: 'mpa',
	publicDir: false,
	build: { outDir: 'build/client' },
	plugins: [{
		name: 'static-oremus-routes',
		configurePreviewServer(server) {
			server.middlewares.use((request, _response, next) => {
				const { pathname, search } = new URL(request.url ?? '/', 'http://localhost');
				if (/^\/[\w-]+$/.test(pathname)) {
					const html = `${pathname}/index.html`;
					request.url = (existsSync(`build/client${html}`) ? html : '/__spa-fallback.html') + search;
				}
				next();
			});
		}
	}]
});
