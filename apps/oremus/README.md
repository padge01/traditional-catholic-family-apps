# Oremus

Traditional Catholic family prayer for each day of the 1962 calendar, from 2026 to 2040.

- **Today:** the feast, its colour and rank, a children's story, a picture and available readings.
- **Mass:** the day's propers or the full Order of Mass, with a choice of forms when there is more than one.
- **Divine Office:** Matins, Lauds, Prime, Terce, Sext, None, Vespers and Compline. The reader opens at Lauds.
- **Rosary:** the mysteries of the day, a meditation and a line for the children at each decade that change each time it is prayed, a bead counter and optional synchronised recordings.
- **Jesse Tree:** a story and painting for each day of Advent.
- **Prayers:** daily, Marian and Eucharistic prayers and devotions.
- **Calendar:** each month, with US holy days of obligation and the SSPX's fasting and abstinence marks.
- **About** (web): sources, installation, offline status and details to copy when reporting a correction.

The installable website (`web/`) and the native app targeting Android TV, Fire OS and Apple TV ([TV guide](tv/README.md))
read the same content (`content/`). Mass and Office are in Latin and English, with a side-by-side option on the web.
Prayers and Rosary also offer [Irish](content/data/irish-sources.md): all 20 prayer-book entries in every season (the
Regina Caeli too, in Eastertide), and the whole Rosary with every prayer after it. Meditations and notes stay in English.

All 5,479 days have stories, pictures and all eight hours of the Roman Office. Each hour shows its own title, which
can differ from the US calendar. Every day's Mass includes a Gospel or Passion. On 55 days the missal engine gives
another feast's Mass, so Oremus puts the Ordo's feast together from the engine's and the Ordo's own texts, marking any
part the Ordo gives in Latin only. See [content review](CONTENT-REVIEW.md).

## Running it

From the repository's root, with Node.js 24 and pnpm 10:

```bash
pnpm install
pnpm oremus:dev        # http://localhost:5173
pnpm oremus:build      # a static site in web/build/client
```

The calendar, Masses, Office, pictures and licensed recordings are checked in. The public build stages an allowlist
and checks the resulting site, including recording hashes. Serve only `apps/oremus/web/build/client/`, never the development tree.
The site expects to be served at the root of its address. For a folder, build with that folder:
`OREMUS_BASE_PATH=/traditional-catholic-family-apps/oremus/ pnpm oremus:build`, as the public site on GitHub Pages is.

### Offline on a phone

Open the production site over HTTPS. Use **Share → Add to Home Screen** in Safari on iPhone or the install option
in Chrome on Android. Launch the installed app online and check **About → Ready for offline prayer** before going
offline. This saves the calendar, stories, prayer book and Rosary, plus the Office and available Mass texts
(propers and full order) for today and tomorrow.
Other dates' readings, pictures and recordings may need a connection. Browser storage can be cleared; reconnect to refresh
the copy. To pick up a new build, close all Oremus tabs and app windows, then reopen online.

### On a home server

`web/Dockerfile` builds the site into an nginx image. Build it from the repository's root:

```bash
docker build -f apps/oremus/web/Dockerfile -t oremus .
docker run -d -p 8075:3000 -v /path/to/oremus-media:/media:ro oremus
```

The mounted folder is optional (see below). A [home TV build](tv/README.md#home-build) streams its recordings from
this server.

### Recordings

The public site and TV app include the Angelus bells, nine sets of Gregorian chant, eight shorter chants and pieces of
polyphony, and the sung Latin Rosary in two voices (Verbum Gloriae and a monastic choir) with synchronised prayer and
bead cues. The recordings are AAC (`.m4a`). See [recording sources and licences](content/data/recordings.md).

To add your own chants locally, put MP3 or `.m4a` files in an `audio/` folder with the file names listed in
`CHANT_TRACKS` in `content/src/chant.ts`. For `pnpm oremus:dev` the folder is `~/.cache/family-tv-media/oremus/audio` (or
`$OREMUS_MEDIA/audio`); for the Docker image, mount the folder holding `audio/` at `/media`.

For recorded Rosaries, `audio/rosary.json` holds a `voices` array and an optional `default` voice ID. Each voice
has an `id`, `label`, `lang` (`en` or `la`) and `files` mapping sets (`joyful`, `sorrowful`, `glorious`) to paths
such as `audio/joyful.mp3`. A voice with the same `id` as a public one (`verbum-gloriae`, `gregorian`) is ignored. In `audio/cues/<id>.json`, each recorded set has a `duration` in seconds and `steps`
mapping Rosary step IDs to arrays of start times in seconds (`null` for an omitted cue). Optional `extras` are
`[seconds, label]` pairs. The public build never copies this local directory.

## Rebuilding the content

```bash
pnpm oremus:content
```

This rewrites `web/public/content` and checks it. It needs git and Perl. On first use it fetches the pinned
Divinum Officium revision into `content/.cache`. The calendar responses are in `content/data/ordo`. Review the
generated diff and [known exceptions](CONTENT-REVIEW.md) before accepting any change. A site build or release
check uses the checked-in data and does not regenerate it.

## Release checks

```bash
pnpm oremus:release
```

From the repository root, this checks web and TV types and unit tests, runs browser tests in Chrome, builds the
public site, then exercises that build on loopback including offline, date changes, deep links and playback of
the bundled recordings. Inspect `apps/oremus/web/test-results/` for the nine web views at 390,
1024 and 1440 px in light and dark.

`pnpm pages:build` then assembles the public GitHub Pages site, with Oremus in its folder and the TV and Roku
editions beside it, and `pnpm pages:check` checks it as Pages serves it (see
[hosting and content updates](tv/UPDATES.md)). The [CI workflow](../../.github/workflows/oremus.yml) runs all of this in
Chromium in a clean checkout, also checks TV staging, and saves the web build and screenshots for 14 days. It never
deploys.

### Before sharing

The public site is GitHub Pages, deployed when an Oremus release is published. Follow
[hosting and content updates](tv/UPDATES.md) for the release order. The local checks do not upload a site, switch a
live edition or update an already installed app.

1. Have the maintainer review both themes and the content exceptions with the chapel's books. Check the reuse
   terms and credits for the texts, adapted fonts, pictures and bells. Resolve any outstanding permissions.
2. With approval, release as [hosting and content updates](tv/UPDATES.md) sets out. On any other server, serve
   files and prerendered pages first; use `__spa-fallback.html` for other page routes, not missing assets.
   Revalidate HTML, JSON, `sw.js` and the manifest; cache hashed assets as immutable. See
   [nginx settings](web/docker/nginx.conf).
3. Test a fresh install on iPhone and Android, not just a browser preview. Check Today and tomorrow's readings,
   a decade, a prayer and a calendar link after a cold start in airplane mode. Reconnect, check a new build and
   confirm a Rosary in progress is not interrupted. Verify the date and build in **About → Copy details**.
4. With permission, invite three to five families for a week. Ask for copied correction details and what went
   wrong. Fix and recheck issues before requesting approval to publish more widely.
5. Each Pages deploy switches the whole site at once and drops the previous build's hashed files. To roll back,
   release a new commit that restores the good content; never deploy an older tag. Check the build in About after
   reopening.

TV packaging, signing, remote checks and approval are separate. See the [TV checklist](tv/README.md#public-build-checklist),
[Play and Fire OS builds](tv/ANDROID.md) and [store submission kit](store/README.md). The [Roku app](roku/README.md)
includes Today, the calendar, available English Gospels and Collects, the Rosary, daily prayers and the Jesse Tree.
Its connected edition loads Mass and Office texts on demand, requests larger pictures and streams recordings.

## Sources and credits

- **The calendar** (each day's feast, rank, colour, commemorations, fasting and abstinence) is the SSPX Ordo for the
  United States, from [ordo.fsspx.org](https://ordo.fsspx.org).
- **The Masses and Office** are produced by the [Divinum Officium](https://github.com/DivinumOfficium/divinum-officium) project's
  engine (MIT licence), following the 1960 rubrics.
- **The prayers and the Rosary** include Irish from printed prayer books and catechisms, respelled into modern spelling, and our own wording where nothing was printed ([sources](content/data/irish-sources.md)). The Jesse Tree's verses
  are from the Douay-Rheims Bible (Challoner).
- **The Rosary's meditations** (read as each mystery begins) are verses of the Douay-Rheims Bible and points of meditation
  from *The Rosary of the Blessed Virgin Mary; with prayers and points of meditation*, for the members of the Living
  Rosary (1870), public domain, scanned at [archive.org](https://archive.org/details/RosaryOfTheBlessedVirginMary), each
  word for word. The lines for the children are our own.
- **The pictures** are reproductions of public-domain works, mostly illuminated manuscripts. Each one's title, artist
  and the institution that holds it are shown beneath it, and listed in `content/data/day-pictures.json`. The Rosary,
  Jesse Tree and Prayers paintings are credited in `content/src`. Some holders, such as the BnF (Gallica), ask for
  credit or set terms of their own for reuse.
- **The Gregorian chants, polyphony and sung Rosaries** retain [their own licences](content/data/recordings.md), not the
  code licence. The Gregorian Rosary, Palestrina's Salve Regina and Victoria's Alma Redemptoris Mater came without
  credits; their source is unknown.
- **The Angelus bells** (`content/media/sounds/angelus-bells.m4a`) are the Angelus rung at St. Mary in Lyskirchen,
  Cologne, recorded by Andreasdz. and shared on
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Angelusl%C3%A4uten_Beispiel.ogg) under
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); converted to AAC, otherwise unchanged.
- **The fonts** are Jacquard 24 by Sarah Cadigan-Fried under the [SIL Open Font License](web/public/licenses/Jacquard24.txt)
  and Alagard by Pix3M (Hewett Tsoi) under [CC BY 3.0](web/public/licenses/Alagard.txt), adapted for Oremus. The site also includes
  the [Divinum Officium](web/public/licenses/Divinum-Officium.txt) and [Oremus](web/public/licenses/Oremus.txt) licences.
- **The children's stories**, the "Look closely" notes and the captions were written for Oremus, under the repository's
  MIT licence. They are never presented as the Church's own text.
