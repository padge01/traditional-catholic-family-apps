import { resolve } from 'node:path';
import { build } from 'vite';

// The static suite pages share Oremus's client module without loading React or a remotely hosted script.
export async function buildVisits(outDir, endpoint) {
	const [{ output }] = await build({
		configFile: false,
		publicDir: false,
		define: { 'import.meta.env.VITE_PLAUSIBLE_EVENT_URL': JSON.stringify(endpoint) },
		build: {
			outDir,
			emptyOutDir: false,
			lib: { entry: resolve(import.meta.dirname, '../app/lib/visits.ts'), formats: ['es'], fileName: () => 'visits-[hash].js' }
		}
	});
	return output[0].fileName;
}
