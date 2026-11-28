import { familyApp } from '@family/web-shell/vite';
import app from './family-app.json' with { type: 'json' };

// One source, every target: see packages/web-shell (npm run build | build:offline | build:pages).
export default familyApp({
	...app,
	// The static version renders on the client (the day comes from the device's date).
	fallback: 'index.html',
	prerender: { entries: [] }
});
