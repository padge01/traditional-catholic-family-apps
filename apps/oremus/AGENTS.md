# Oremus (`apps/oremus`)

Traditional Catholic family prayer for each day of the 1962 calendar: the day's feast and picture, the Rosary, the Mass
and Office, prayers, and the calendar. Inherits all repo-wide rules from the root `AGENTS.md`.

## Liturgical & content rules

- **Never write liturgical rules.** The calendar comes from the SSPX Ordo (`ordo.fsspx.org`, US calendar); the Mass and
  Office texts come from Divinum Officium. Both are fetched at build time by `apps/oremus/content/`. If they disagree
  with the chapel, list the day for review; do not code around it. (The content build prints days where Divinum
  Officium's Mass is another feast's and leaves their Mass out.)
- **Never make up devotional text.** Prayers and readings are the Church's own: the day's Gospel and Collect from the
  Missal, and prayers from approved books. Our own words are only plain labels, picture notes ("Look closely") and the
  short children's story that opens each day (`content/data/day-stories.json`: a feast's own, otherwise its season's),
  never set out as the Church's text and never a prayer.
- **Liturgical colour always shows its name** (never colour alone).
- **Content is data, never code:** prayers, picture choices, and name tables live in `apps/oremus/content/`, validated
  by its Valibot schema. Home-only recordings are left out of the repository and public builds.

## Layout

```
apps/oremus/content/   @oremus/content: Valibot schema, SSPX calendar, Divinum Officium Masses, Rosary data, pictures
apps/oremus/web/       @oremus/web: React Router 8 (static, prerendered), shadcn/ui on Base UI, Tailwind 4
apps/oremus/tv/        (to come) Android TV and Apple TV (React Native / Expo), reading the same content
apps/oremus/roku/      (to come) Roku channel, reading the same content
```

## Commands (run from repo root)

```bash
pnpm install
pnpm oremus:content    # rebuild web/public/content, which is in git (YEARS=2026-2040; SSPX answers cached in
                       # content/data/ordo); needs git and perl: clones Divinum Officium into content/.cache on
                       # first run (~2 min). Pictures stay in content/media; the site links them as /media.
pnpm oremus:dev        # website on http://localhost:5173
pnpm oremus:typecheck
pnpm oremus:test       # unit tests (Vitest) for web/app/lib and content/src
pnpm oremus:e2e        # browser tests (Playwright, in Chrome; use --workers 2 if CPU is busy)
pnpm oremus:build
```

## Visual & layout invariants

- **Two fonts** in `apps/oremus/web/app/assets`: Jacquard (`font-heading`) for the name, feasts, and titles; Alagard
  (`font-sans`) for everything else. Icons are `PixelIcon` (`components/pixel-icon.tsx`), drawn on the same pixel grid.
- **One scale:** every size in the screens is in rem (never `text-[19px]`), and `html` in `app.css` sets the scale:
  112.5% from 640px wide, the browser's own 16px on a phone. The computer layout (`wide:`) starts at 1080px. Pixel art
  (the gilded initial, `PixelIcon`) keeps whole screen pixels.
- **Zero movement:** the header stays one height on every day and every page, and no scrollbar is drawn
  (`scrollbar-width: none` on `html`, not `scrollbar-gutter`), so nothing shifts sideways and the header's gold line
  runs edge to edge (`e2e/header.spec.ts` checks all three).
- **Unbuilt sections** are listed once in `apps/oremus/web/app/lib/sections.ts` (`COMING`). Only the sections' own names
  lead to them; other entry points wait on `isBuilt()`.
