# Oremus (`apps/oremus`)

Traditional Catholic family prayer for each day of the 1962 calendar: the day's feast and picture, the Rosary, Mass,
the Divine Office, prayers, the Jesse Tree and the calendar. Inherits all repo-wide rules from the root `AGENTS.md`.

## Liturgical & content rules

- **Never write liturgical rules.** The calendar comes from the SSPX Ordo (`ordo.fsspx.org`, US calendar); Mass and
  Office come from a pinned Divinum Officium revision. `apps/oremus/content/` builds the data. Leave mismatched
  Masses unlinked. Preserve the Roman Office's own title for each hour, even when it differs from the US calendar.
  List disagreements for review in `CONTENT-REVIEW.md`; do not code around them.
- **Never make up devotional text.** Prayers and readings are the Church's own: the day's Gospel and Collect from the
  Missal, and prayers from approved books. Our own words are only plain labels, picture notes ("Look closely") and the
  short children's story that opens each day (`content/data/day-stories.json`: a feast's own, otherwise its season's),
  never set out as the Church's text and never a prayer.
- **Liturgical colour always shows its name** (never colour alone).
- **Content is data, never code:** prayers, picture choices, and name tables live in `apps/oremus/content/`, validated
  by its Valibot schema. Home-only recordings are left out of the repository and public builds.

## Layout

```
apps/oremus/content/   @oremus/content: Valibot schema, SSPX calendar, Divinum Officium Mass and Office, prayers, pictures
apps/oremus/tv/        @oremus/tv: one Expo Router app for TV, phone and web; `.tv.tsx` screens are the TV's (EXPO_TV=1).
                       Its web export is the website (tv/dist/web). See tv/README.md
apps/oremus/web/       @oremus/web: the books and icons, the site's scripts and every browser test. `app/` is the former
                       React Router website: no build uses it, and it goes once the Expo site is accepted
apps/oremus/roku/      Native Roku SceneGraph app; offline prayer books, connected Mass, Office and recordings
apps/oremus/store/     Local submission checklist, draft listings and privacy policy
```

## Commands (run from repo root)

```bash
pnpm install
pnpm oremus:content    # rebuild web/public/content, which is in git (YEARS=2026-2040; SSPX answers cached in
                       # content/data/ordo); needs git and perl: clones Divinum Officium into content/.cache on
                       # first run. Pictures stay in content/media; the site links them as media/.
pnpm oremus:dev        # website on http://localhost:5173
pnpm oremus:typecheck
pnpm oremus:test       # unit tests (Vitest) for web/app/lib and content/src
pnpm oremus:e2e        # browser tests (Playwright, in Chrome; use --workers 2 if CPU is busy)
pnpm --filter @oremus/web exec playwright test -c playwright.today.config.ts   # Expo phone and web screens
pnpm --filter @oremus/web e2e:tv   # Expo TV screens in the browser, driven with arrows, Enter and Escape
pnpm oremus:build      # the website, from the Expo app, in apps/oremus/tv/dist/web
pnpm oremus:release    # web and TV types and tests, website, Expo and TV browser checks, verified public web build;
                       # no deployment
pnpm pages:build       # the GitHub Pages site in build/pages; no deployment
pnpm pages:check       # that site as Pages serves it: TV and Roku files by SHA-256, then browser checks
```

The public site serves Oremus from a folder (`OREMUS_BASE_PATH=/oremus/`); every
other build serves it at `/`. Links go through Expo Router and file addresses through `src/content.ts`, never a path
written by hand. Hosting and releases: `apps/oremus/tv/UPDATES.md`.

## Visual & layout invariants

Phone and web screens are `apps/oremus/tv/src/routes/*.tsx`, all built on `components/Page.tsx`; the TV's are
`src/screens`.

- **Two fonts:** Jacquard (`font-heading`) for the name, feasts and titles; Alagard (`font-sans`) for everything else,
  or Literata for the words to read (`ReadingText`) when the reader chooses it. Icons are `PixelIcon`.
- **One scale:** the named text sizes in `src/type-scale.json` (`text-label`, `text-reading`, `text-heading`…), never
  `text-[19px]` in a phone or web screen. Colours and rules are theme tokens.
- **One of each control:** `ui/action.tsx` for buttons and links that look like them, `ui/chooser.tsx` for a choice
  behind its own button, `ReadingChoices` for a few side by side, `ui/range.tsx` for sliders, `OrderList` for the order.
- **Three layouts** (`lib/layout.ts`): one bar and a menu under 768px; the full header from there; the painting beside
  the words, with the whole order under it, from 950px. A phone on its side has no header bar.
- **Zero movement:** the header keeps one height on every day and page, the date's arrows stay where they are, and Next
  stays in one place from part to part.
- **Navigation:** `SECTIONS` in `components/SiteHeader.tsx` lists the pages in menu order. Keep the seasonal Jesse Tree
  link on Today.
