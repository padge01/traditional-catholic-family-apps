# Oremus TV

The native app targets Android TV, Fire OS and Apple TV. It bundles the calendar, available Mass texts, all eight
hours of the Divine Office, prayers, pictures, initials and Angelus bells. By default it also includes nine sets of
Gregorian chant, six shorter chants and three sung Latin Rosaries and needs no server. The smaller connected edition streams those recordings.
The [recording licences](../content/data/recordings.md) are separate from the code licence.
The US SSPX Ordo supplies holy days of obligation (`ofPrecept`); fast and abstinence marks follow the SSPX's
own discipline (`fsspx.fast`, `fsspx.abstinence`). See [sources and credits](../README.md#sources-and-credits).

## Verify

From the repository root, with Node 24 and pnpm 10, after `pnpm install`:

```sh
pnpm oremus:tv:typecheck
pnpm oremus:tv:test
pnpm oremus:tv
```

Open `http://localhost:5291` in Chrome. Use arrows, Enter (OK) and Escape (Back). Check Day and Evening pages,
including `?screen=calendar&date=2026-02-18` (SSPX fast and abstinence) and `?date=2026-12-25` (US holy day).
Check that a chosen date stays put until **Today** is selected. With no date selected, leave Today across local
midnight and background it overnight: it should catch up on resume. Repeat during the Rosary: the mystery and
bead should stay put until you return to Today. The preview does not test native remotes or offline packaging.

Open `?screen=mass&date=2026-12-25&view=full`. Change Mass forms, switch to propers, select a section and turn
pages with the remote. Open `?screen=office&date=2026-12-24&hour=vespers` and check the hour's own title.
Switch hours and languages, then return to Today and verify that the selected date has not changed. Check
Gaeilge in Prayers and Rosary, including a prayer that falls back to English.

Only for private builds or previews, set `OREMUS_INCLUDE_LOCAL_AUDIO=1` to include recordings from
`$OREMUS_MEDIA/audio` (default `~/.cache/family-tv-media/oremus/audio`). Never distribute those builds.

## Connected edition

From `apps/oremus/tv`, unset `OREMUS_INCLUDE_LOCAL_AUDIO` and run `pnpm export-content`. This leaves the active
native stage alone and prints a local `dist/content/<version>` directory. `manifest.json` lists file sizes and
SHA-256 digests. The version is the first 16 hexadecimal characters of the digest of the ordered file inventory.
Changing content or notices creates a new directory; keep previous versions available for older clients.

After approval, serve only verified exports and update files, never the repository or development public folders.
Use HTTPS, immutable caching, no authentication or redirects, JPEG images and `audio/mpeg` with byte ranges.
Verify the hosted manifest against the local copy and test a range request (`206`, correct `Content-Range`)
and seeking on each device. The local builds do not test a live host. Set `OREMUS_CONTENT_URL` to the directory
URL ending in `/<version>` with no trailing slash. A placeholder host is for unsigned tests only.

The connected build keeps the same texts and bells offline. Larger pictures load over bundled previews without
changing frame size. Audio starts on request. **Chant → Save all audio** downloads all eighteen recordings to the
TV's cache, checking size and SHA-256 before moving each file into place. Cancel or retry without downloading
completed tracks again. The OS can evict files; clearing the app cache also removes them. Missing tracks stream
on the next play. Verify cancellation, cache eviction, offline playback and failure/retry on actual hardware.

The connected edition checks for compatible data updates in the background at launch. A verified change is
used on the next cold start, not during a prayer. The offline build does not check for changes. Follow
[hosting and content updates](UPDATES.md) for the website, TV packages, publishing order and rollback.

## Public build checklist

Use a clean checkout with the checked-in content. Staging replaces `.native-assets/oremus`; Gradle and Xcode
use the last staged files, not the current environment. From `apps/oremus/tv`:

```sh
unset OREMUS_INCLUDE_LOCAL_AUDIO OREMUS_CONTENT_URL
pnpm stage-assets:public
pnpm check-assets:public
```

- **Play and Fire OS:** follow [Android releases](ANDROID.md). Use the same URL for streaming staging, checks
  and builds. Run `pnpm build:play --unsigned` and `pnpm build:fire --unsigned` sequentially for local checks.
  They restage content and run prebuild. Do not submit these files. See the [submission checklist](../store/README.md).
- **Apple TV** (macOS, Xcode and CocoaPods): run `EXPO_TV=1 pnpm exec expo prebuild --platform ios`, open the
  generated workspace and verify the tvOS target, artwork and signing before archiving.
- Inspect `oremus/` assets: 2026–2040 calendars, 180 Office months, the 13 books they share, full Mass index and
  dictionary pages, notices, no `audio/` directory and fifteen tracks in `chant.json`. Expect nineteen MP3s offline or
  only the bells and an eighteen-track `delivery.json` when streaming. The [Roku reader](../roku/README.md) builds separately.
- After approval to install, cold-start the release offline without Metro. Check remote focus and Back, date
  rollover, readings, Rosary progress and bells. Get maintainer review and approval before publishing.
