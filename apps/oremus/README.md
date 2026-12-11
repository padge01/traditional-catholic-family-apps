# Oremus

Traditional Catholic family prayer for each day of the 1962 calendar, from 2026 to 2040.

- **Today:** the day's feast, its colour and rank, a picture with something for children to look for, a short story
  for children, and the day's Gospel and Collect.
- **Mass:** the day's Mass, Latin beside English.
- **Rosary:** the mysteries of the day, part by part, with a bead counter, in English or Latin.
- **Jesse Tree:** a story and painting for each day of Advent.
- **Prayers:** daily, Marian and Eucharistic prayers and devotions, English beside Latin.
- **Calendar:** each month, with its great days and its fasting and abstinence.

It is a website (`web/`) that works as an app on a phone's home screen and keeps working offline, and an Android TV app
(`tv/`). Both read the same content (`content/`).

## Running it

From the repository's root, with Node.js 24 and pnpm 10:

```bash
pnpm install
pnpm oremus:dev        # http://localhost:5173
pnpm oremus:build      # a static site in web/build/client
```

Everything the site needs is in git: the calendar, the Masses and the pictures. The built site is plain files, so any
web server can serve it. It needs one rule: an address that is not a file is answered with `__spa-fallback.html`.
Phones only keep the site offline when it is served over https.

### On a home server

`web/Dockerfile` builds the site into an nginx image. Build it from the repository's root:

```bash
docker build -f apps/oremus/web/Dockerfile -t oremus .
docker run -d -p 8075:3000 -v /path/to/oremus-media:/media:ro oremus
```

The mounted folder is optional (see below).

### Recordings (optional)

No recordings are in git. To have the chant player, put MP3s in an `audio/` folder with the file names listed in
`content/src/chant.ts`. For `pnpm oremus:dev` the folder is `~/.cache/family-tv-media/oremus/audio` (or
`$OREMUS_MEDIA/audio`); for the Docker image, mount the folder holding `audio/` at `/media`. Without them the chant
button stays hidden.

## Rebuilding the content

```bash
pnpm oremus:content
```

This rewrites `web/public/content` from the sources below and checks it. It needs git and perl. On its first run it
downloads Divinum Officium into `content/.cache`, which takes about two minutes. The calendar's answers are kept in
`content/data/ordo`, so it needs no network after that.

## Checks

```bash
pnpm oremus:typecheck
pnpm oremus:test       # unit tests
pnpm oremus:e2e        # browser tests, in Chrome
```

## Sources and credits

- **The calendar** (each day's feast, rank, colour, commemorations, fasting and abstinence) is the SSPX Ordo for the
  United States, from [ordo.fsspx.org](https://ordo.fsspx.org).
- **The Masses** are produced by the [Divinum Officium](https://github.com/DivinumOfficium/divinum-officium) project's
  engine (MIT licence), following the 1960 rubrics.
- **The prayers and the Rosary** are the Church's traditional prayers, in English and Latin. The Jesse Tree's verses
  are from the Douay-Rheims Bible (Challoner).
- **The Rosary's meditations** (read as each mystery begins) are the points of meditation from *The Rosary of the Blessed Virgin Mary; with
  prayers and points of meditation*, for the members of the Living Rosary (1870), public domain, scanned at
  [archive.org](https://archive.org/details/RosaryOfTheBlessedVirginMary).
- **The pictures** are reproductions of public-domain works, mostly illuminated manuscripts. Each one's title, artist
  and the institution that holds it are shown beneath it, and listed in `content/data/day-pictures.json`. The Rosary,
  Jesse Tree and Prayers paintings are credited in `content/src`. Some holders, such as the BnF (Gallica), ask for
  credit or set terms of their own for reuse.
- **The Angelus bells** (`content/media/sounds/angelus-bells.mp3`) are the Angelus rung at St. Mary in Lyskirchen,
  Cologne, recorded by Andreasdz. and shared on
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Angelusl%C3%A4uten_Beispiel.ogg) under
  [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); converted to MP3, otherwise unchanged.
- **The fonts** are Jacquard 24, by Sarah Cadigan-Fried, under the SIL Open Font License, and Alagard, by Hewett
  Tsoi.
- **The children's stories**, the "Look closely" notes and the captions were written for Oremus, under the repository's
  MIT licence. They are never presented as the Church's own text.
