/** @type {import('tailwindcss').Config} */
module.exports = {
	darkMode: 'class',
	content: ['./index.ts', './src/**/*.{ts,tsx}'],
	presets: [require('nativewind/preset')],
	theme: {
		extend: {
			fontFamily: {
				heading: ['Jacquard'],
				sans: ['Alagard'],
				reading: ['Literata']
			},
			colors: {
				background: 'var(--background)',
				foreground: 'var(--foreground)',
				card: {
					DEFAULT: 'var(--card)',
					foreground: 'var(--card-foreground)'
				},
				popover: {
					DEFAULT: 'var(--popover)',
					foreground: 'var(--popover-foreground)'
				},
				primary: {
					DEFAULT: 'var(--primary)',
					foreground: 'var(--primary-foreground)'
				},
				secondary: {
					DEFAULT: 'var(--secondary)',
					foreground: 'var(--secondary-foreground)'
				},
				muted: {
					DEFAULT: 'var(--muted)',
					foreground: 'var(--muted-foreground)'
				},
				accent: {
					DEFAULT: 'var(--accent)',
					foreground: 'var(--accent-foreground)'
				},
				border: 'var(--border)',
				ring: 'var(--ring)',
				'focus-bg': 'var(--focus-bg)',
				rubric: 'var(--rubric)',
				gold: 'var(--gold)',
				overlay: 'var(--overlay)',
				// The browser preview's frame around the TV stage (src/theme.ts PREVIEW_FRAME).
				preview: { page: '#0e0911', key: '#1c1220', edge: '#3a2b42', ink: '#eadfc8', muted: '#b9a88c' }
			}
		}
	},
	plugins: []
};
