// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

declare namespace svelteHTML {
	interface IntrinsicElements {
		'media-controller': Record<string, unknown>;
		'media-control-bar': Record<string, unknown>;
		'media-play-button': Record<string, unknown>;
		'media-seek-backward-button': Record<string, unknown>;
		'media-seek-forward-button': Record<string, unknown>;
		'media-time-range': Record<string, unknown>;
		'media-time-display': Record<string, unknown>;
		'media-duration-display': Record<string, unknown>;
		'media-mute-button': Record<string, unknown>;
		'media-playback-rate-button': Record<string, unknown>;
		'media-fullscreen-button': Record<string, unknown>;
		'media-captions-button': Record<string, unknown>;
	}
}

declare module 'svelte/elements' {
	interface HTMLAttributes<T> {
		/** media-chrome: a child of <media-controller> that its auto-hide must leave alone. */
		noautohide?: boolean | '' | null;
	}
}

export {};
