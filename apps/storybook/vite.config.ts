import { familyApp } from '@family/web-shell/vite';
import app from './family-app.json' with { type: 'json' };

// One source, every target: see packages/web-shell (npm run build | build:offline | build:pages).
export default familyApp({
	...app,
	prerender: { entries: ['/', '/listen'], handleHttpError: 'warn' }
});
