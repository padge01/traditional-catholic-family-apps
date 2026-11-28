/**
 * The always-dark rooms (the film, the Listen & Rest gallery): shared Tailwind classes for media-chrome's
 * custom properties, its buttons, @family/ui buttons on the dark, and tv-kit's focus drawn in light ink.
 */

/** tv-kit's ring and selected states in light ink on the dark. */
export const nightTv = '[--tv-ink:#f2e8d5] [--tv-bg:#14100c] [--tv-raised:#1c1712] [--tv-soft:#d9ccb4] [--tv-selected-bg:#f2e8d5] [--tv-selected-fg:#14100c]';

/** media-chrome's look, set as custom properties on <media-controller>. */
export const mediaVars =
	'[--media-primary-color:#f2e8d5] [--media-secondary-color:transparent] [--media-control-background:transparent] [--media-control-hover-background:rgb(255_255_255/0.14)] [--media-range-track-background:rgb(242_232_213/0.22)] [--media-range-bar-color:#d4ad5c] [--media-range-thumb-background:#f5dfb0] [--media-range-thumb-width:15px] [--media-range-thumb-height:15px] [--media-range-thumb-border-radius:999px] [--media-range-track-height:6px] [--media-range-track-border-radius:999px] [--media-font-family:var(--text,Georgia,serif)] [--media-font-size:15px] [--media-button-icon-width:20px] [--media-button-icon-height:20px] [--media-focus-box-shadow:none]';

/** media-chrome's own buttons (play, ±seek, captions). */
export const mediaButton = 'h-11 min-w-12 rounded-full border-[1.5px] border-night-ink/30 bg-transparent px-3 text-night-ink';
export const mediaPlayButton = 'min-w-[60px] border-night-ink bg-night-ink/15';

/** An @family/ui Button on the dark. */
export const nightButton = 'h-11 border-[1.5px] border-night-ink/30 bg-transparent px-3.5 text-[15.5px] text-night-ink hover:border-night-ink/60 hover:bg-white/10';

/** The player itself holds focus while its controls are hidden: no ring or lift on the whole bar. */
export const quietFocus = 'focus-visible:scale-none! focus-visible:shadow-none! focus-visible:outline-none!';
