// The home-screen icons, drawn from public/icon.svg (a pixel open book on the parchment): `pnpm icons` writes them to public/.
import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';
import { PAPER } from './app/lib/theme.ts';

const background = { background: PAPER.day, fit: 'contain' } as const;

export default defineConfig({
	headLinkOptions: { preset: '2023' },
	preset: {
		...minimal2023Preset,
		transparent: { ...minimal2023Preset.transparent, padding: 0 },
		maskable: { ...minimal2023Preset.maskable, resizeOptions: background },
		apple: { ...minimal2023Preset.apple, resizeOptions: background }
	},
	images: ['public/icon.svg']
});
