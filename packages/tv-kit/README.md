# @family/tv-kit

The one way Storybook, Oremus and The Bible in Pictures do TV-remote and keyboard UI: spatial focus,
one Back policy, overlays, media, and the shared look of focus, selected and current.

It replaces the hand-written `nav.ts`, per-page `keydown` handlers, `moveBrowseFocus` and HUD timers.
Those fought each other; that is why Back and focus kept needing fixes.

## Why Norigin Spatial Navigation Core

Spatial navigation comes from **`@noriginmedia/norigin-spatial-navigation-core`**. Candidates checked on 26 Nov 2026:

| Library | Licence | Last release | Downloads / month | Notes |
|---|---|---|---|---|
| **Norigin Spatial Navigation Core 4.2.1** | MIT | 17 Nov 2026 (monthly releases) | ~168k (+245k for its React wrapper) | Framework-agnostic core. Areas remember their last focused child, focus boundaries per direction, `focusable` per item, preferred child. Built and used by Norigin Media for broadcasters' Smart TV apps. About 17 KB min+gzip. |
| BBC `lrud` 8.0.0 | Apache-2.0 | Jun 2022 | ~17k | Good model (containers, last focus), but unmaintained for over four years, and it needs a parallel tree kept by hand. |
| `js-spatial-navigation` 1.0.1 | MPL-2.0 | May 2022 | ~750 | Sections and `enterTo: 'last-focused'`, but stale and little used. |
| WICG `spatial-navigation-polyfill` 1.3.1 | MIT | May 2022 | ~12k | Polyfill for a spec that stalled; no remembered focus per area; 2 MB package. |

The brief said Norigin's library was React-only. That was true of the old package
(`@noriginmedia/norigin-spatial-navigation`); since 2026 its logic lives in this separate
framework-agnostic core, which the React package now wraps. tv-kit wraps it in Svelte attachments instead.

What tv-kit adds on top, in about 300 lines:

- Svelte 5 attachments (`{@attach tvArea()}`, `{@attach tvItem()}`) that register DOM elements and find their area.
- **Only visible content takes focus**: before each key press, items that are inert, hidden, behind an open
  modal `<dialog>`, or auto-hidden media-chrome controls are taken out (`isAvailable` in `policy.ts`).
- Lost focus (the focused thing vanished or went inert) comes back to the last item or its nearest
  visible area; the first key press after that only shows where focus is.
- Areas remember their last item across screens (by `id`), so Back to the shelf lands on the book you opened.
- An area with nothing remembered prefers its `aria-current` item: Up into the top bar lands on the current tab.
- Layout is measured on screen (so carousel transforms count) but without the focus lift, so a lifted
  button never hides its neighbour.
- OK/Enter stays native: it clicks the focused button or link.
- **The page scrolls with focus** (up and down only), keeping some room around the focused item and
  going all the way at the top and foot of a page, so nothing focusable is ever off screen.
- **An area with nothing to focus is passed over**, so an empty region can never swallow the arrows.
- **Overlays give focus back**: when an overlay closes (any kind of Back), focus returns to what opened it.

## Use

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
	import '@family/tv-kit/styles.css';
	import { page } from '$app/state';
	import { TvKit, tvArea, tvItem } from '@family/tv-kit';
	let { children } = $props();
	const tv = $derived(page.url.searchParams.has('tv'));
</script>

<TvKit home="/" {tv} />

<nav {@attach tvArea({ id: 'topbar', stop: ['up', 'left', 'right'] })}>
	<a href="/?tv" aria-current="page" {@attach tvItem({ id: 'books' })}>Books</a>
	<a href="/listen?tv" {@attach tvItem({ id: 'listen' })}>Listen</a>
</nav>
{@render children()}
```

```svelte
<!-- a screen -->
<script lang="ts">
	import { onBackPause, openOverlay, setKeyHints, TvDialog, tvArea, tvItem } from '@family/tv-kit';
	let reading = $state(false);
	$effect(() => setKeyHints([{ key: 'OK', label: 'Open' }, { key: 'Back', label: 'Home' }]));
	$effect(() => onBackPause({ playing: () => reading, pause: () => (reading = false) }));
</script>

<ul {@attach tvArea({ id: 'shelf', stop: 'row', autofocus: true })}>
	{#each books as b (b.slug)}
		<li><a class="tv-card" href="/book/{b.slug}" {@attach tvItem({ id: b.slug })}>{b.title}</a></li>
	{/each}
</ul>

<button onclick={() => openOverlay('chapters')} {@attach tvItem({ id: 'chapters' })}>Chapters</button>
<TvDialog id="chapters" label="Chapters">…</TvDialog>
```

```svelte
<!-- src/routes/+error.svelte -->
<script lang="ts">
	import { TvError } from '@family/tv-kit';
</script>
<TvError />
```

### API

| | |
|---|---|
| `<TvKit home tv menu />` | Once, in the root layout. `menu="topbar"` (the menu bar's area id) is for an app whose screens are tabs: on TV, Back in a page goes up to the menu bar, Back there goes to the home tab, and only Back on the home tab leaves. Starts spatial focus (arrows move focus only when `tv`), runs Back for Escape/Backspace and for the Android shell (`window.familyTv.back()`), puts focus back after each navigation, shows `<Loading>` while SvelteKit navigates, and the key hint. |
| `tvArea({ id?, stop?, autofocus? })` | A region. `stop`: `'row'` (left/right: rows stop at their ends), `'column'`, `'all'` (dialogs), or a list (`['up','left','right']` for a top bar: entered only by Up from the content, left only by Down). `autofocus`: focus here when a screen opens. |
| `tvItem({ id?, onArrow?, disabled? })` | Something focusable. `onArrow(dir)` returns `false` when it handled the key (e.g. a reader turning a page). |
| `tvMedia({ id? })` | On `<media-controller>`. media-chrome keeps its own auto-hide; when it hides the controls, focus moves to the player itself (OK plays/pauses, the first arrow brings the controls back). Arrow hotkeys are turned off so arrows move focus; use ±seek buttons. |
| `openOverlay(id, state?)` / `closeOverlay()` / `overlayOpen(id?)` | Overlays and sub-views as shallow-routing history entries (`page.state.tvOverlay`); `state` rides along. Focus returns to the opener when it closes. |
| `<TvDialog id label placement>` | Native modal `<dialog>` bound to `openOverlay(id)`: focus stays inside, the page behind is inert, focus returns to the opener. `placement`: `center`, `sheet`, `side`. |
| `handleBack()` | One press of Back: close overlay → pause → back a screen (or home if opened directly; with `menu`: up to the menu bar, then to the home tab) → `'exit'` only on home. |
| `goBack()`, `goHome()` | For "Back" and "Back to shelf" buttons, so they never add history entries. |
| `onBackPause({ playing, pause })` | Something Back should pause first (playing `<audio>`/`<video>` is found by itself; mark background music `data-tv-back-ignore`). |
| `setKeyHints([{ key, label }])` | This screen's keys, shown briefly after a key press in one place. |
| `<Loading active label inline />` | The loading indicator, for a screen's own waits. |
| `<TvError />` | The shared error page with a focused "Back home". |
| `focusArea(id)`, `focusItem(area, id)`, `focusCurrent(area)`, `restoreFocus(key)` | Move focus deliberately. |

### Styles

`@family/tv-kit/styles.css` gives every app the same states. Map the tokens to the app's palette,
for day and evening:

```css
:root { --tv-bg: var(--bg); --tv-ink: var(--ink); --tv-raised: var(--raised); --tv-font: var(--text); }
```

- **Focus**: a 4 px ring in the ink colour with a 3 px paper-coloured gap (so it reads the same over
  pictures), and a slight lift (`scale: 1.04`). Ink on paper is 10:1 or more in every palette, day and evening.
- **Selected**: `.tv-selected`, or `aria-pressed="true"`, `role=tab aria-selected`, `role=radio aria-checked`:
  a filled, inverted pill. Add `.tv-tick` where a ✓ helps (a list of choices); it is off by default.
- **Current**: `<span class="tv-badge">Now reading</span>`: a word, never only a colour.
- Sizes: `--tv-text-min` 15 px, `--tv-read-min` 22 px, `--tv-target` 44 px (applied to items on touch screens).

## Tests

```sh
npm test            # vitest: Back policy, keys, what may take focus
npm run test:e2e    # Playwright: the demo app (src/routes) at 960×540, keyboard only
npm run dev         # the demo at http://localhost:5199
```
