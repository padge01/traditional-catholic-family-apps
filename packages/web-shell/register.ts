/// <reference types="@unplugin-pwa/core/vanillajs" />
/** Registers the Pages build's service worker (made by @vite-pwa/sveltekit). Returns "apply the update". */
export async function registerServiceWorker(onUpdate: () => void): Promise<() => Promise<void>> {
	const { registerSW } = await import('virtual:pwa-register');
	return registerSW({ immediate: true, onNeedRefresh: onUpdate });
}
