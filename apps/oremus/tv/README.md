# Oremus TV

The native app targets Android TV, Fire OS and Apple TV. It bundles the calendar, available Mass texts, all eight
hours of the Divine Office, prayers, pictures, initials and Angelus bells. By default it also includes nine sets of
Gregorian chant, eight shorter chants and pieces of polyphony, and the sung Latin Rosary in two voices, and needs no
server. The smaller connected edition streams those recordings; a [home build](#home-build) streams them, and the
family's own, from a home server.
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

One Expo Router app serves TV, phone and web. Each route in `src/app` re-exports its screen from `src/routes`; a TV
build (`EXPO_TV=1`) takes the screen's `.tv.tsx` file, with paged layouts for the remote, and phone and web take the
plain file. `pnpm oremus:tv` previews the TV build in a browser.

Open `http://localhost:5291` in Chrome. Use arrows, Enter (OK) and Escape (Back). Check Day and Evening pages,
including `/calendar?date=2026-02-18` (SSPX fast and abstinence) and `?date=2026-12-25` (US holy day).
Check that a chosen date stays put until **Today** is selected. With no date selected, leave Today across local
midnight and background it overnight: it should catch up on resume. Repeat during the Rosary: the mystery and
bead should stay put until you return to Today. The preview does not test native remotes or offline packaging.

Open `/mass?date=2026-12-25&view=full`. Change Mass forms, switch to propers, select a section and turn
pages with the remote. Open `/office?date=2026-12-24&hour=vespers` and check the hour's own title.
Switch hours and languages, then return to Today and verify that the selected date has not changed. Check
Gaeilge in Prayers and Rosary, including a prayer that falls back to English.

Only for private builds or previews, set `OREMUS_INCLUDE_LOCAL_AUDIO=1` to include recordings from
`$OREMUS_MEDIA/audio` (default `~/.cache/family-tv-media/oremus/audio`). Never distribute those builds.

## Connected edition

From `apps/oremus/tv`, unset `OREMUS_INCLUDE_LOCAL_AUDIO` and run `pnpm export-content`. This leaves the active
native stage alone and prints a local `dist/content/<version>` directory. `manifest.json` lists file sizes and
SHA-256 digests. The version is the first 16 hexadecimal characters of the digest of the ordered file inventory.
Changing content or notices creates a new version.

The connected edition streams from the public GitHub Pages site. Set `OREMUS_CONTENT_URL` to
`https://traditionathome.com/oremus/<version>`, with no trailing slash. The apps read
recordings and pictures from the website's own copy, one folder up. `pnpm pages:build` adds each recorded edition's
inventory and changed books beside the website. `pnpm pages:check` reads every file through a local stand-in for
Pages, including byte ranges. After a deploy, `pnpm verify-host <version> --live` does the same against the live
site. Test seeking on each device. A placeholder host is for unsigned tests only. See
[hosting and content updates](UPDATES.md).

The connected build keeps the same texts and bells offline. Larger pictures load over bundled previews without
changing frame size. Audio starts on request. **Chant → Save all audio** downloads all twenty-one recordings to the
TV's cache, checking size and SHA-256 before moving each file into place. Cancel or retry without downloading
completed tracks again. The OS can evict files; clearing the app cache also removes them. Missing tracks stream
on the next play. Verify cancellation, cache eviction, offline playback and failure/retry on actual hardware.

The connected edition checks for compatible data updates in the background at launch. A verified change is
used on the next cold start, not during a prayer. The offline build does not check for changes. Follow
[hosting and content updates](UPDATES.md) for the website, TV packages, publishing order and rollback.

## Home build

For the family's own TV: texts, pictures and bells inside, and every other recording, public and private, streamed
from a home server running the [Docker image](../README.md#on-a-home-server). From `apps/oremus/tv`, with JDK 21 and
the Android SDK as in [Android releases](ANDROID.md):

```sh
unset OREMUS_INCLUDE_LOCAL_AUDIO OREMUS_CONTENT_URL
OREMUS_HOME_MEDIA_URL=http://oremus.example:8075 pnpm build:home
```

`OREMUS_HOME_MEDIA_URL` is the server's address with no trailing slash. The build reads the private recordings from
`$OREMUS_MEDIA/audio` (default `~/.cache/family-tv-media/oremus/audio`): the chants named in `CHANT_TRACKS` and the
voices in its `rosary.json` whose three files and `cues/<id>.json` are present. It records each file's size and SHA-256,
so the folder the server mounts at `/media/audio` must hold the same files. Change either, and rebuild. Plain HTTP is
allowed to that one host only. The result, `dist/android/home/oremus-home.apk`, is 32-bit ARM and signed with the
generated project's Android debug key: for sideloading on the family's own TV, never for a store. Add
`--abi=arm64-v8a` (`node scripts/build-android.mjs home --abi=arm64-v8a`) for an emulator or a 64-bit-only device. A
home build never checks for content updates. Get permission before installing it.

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
  dictionary pages, notices, no `audio/` directory and seventeen tracks in `chant.json`. Expect twenty-two `.m4a`
  recordings and pictures of at most 1280 px offline, or only the bells, 400 px previews and a twenty-one-track
  `delivery.json` when streaming. The [Roku reader](../roku/README.md) builds separately.
- After approval to install, cold-start the release offline without Metro. Check remote focus and Back, date
  rollover, readings, Rosary progress and bells. Get maintainer review and approval before publishing.

## Expo Router preview

Run `pnpm --filter @oremus/tv today` and open `http://localhost:5295/` for the phone and web screens.
On a phone, More opens Mass, Divine Office, Calendar and About. On larger screens those links sit
alongside Rosary and Prayers. Select the painting to enlarge it. During the Jesse Tree days the
reading pane links to the day's ornament, painting and story.

Chant stays active between sections. Select a recording to loop it, or choose Silence. Guided
prayer and the Angelus bells take turns with chant. The player uses `expo-audio` for lock-screen
controls. The volume setting is stored locally on devices that support in-app volume control.

The preview uses the same paintings, calendar, stories, Gospel and Collect as Today. The Aa control
switches reading text between the original Alagard and Literata. It remembers the choice locally.
Literata is bundled through @expo-google-fonts/literata under the [SIL Open Font License](https://github.com/google/fonts/blob/main/ofl/literata/OFL.txt).

Choose Rosary from Today or open `/rosary?date=2026-12-08&step=mystery-1`. Order lets you choose
the mysteries, prayer language, recording and starting prayer. Beads are remembered per date and set
in this tab or app session. Play starts the selected recording at the current bead. On a phone, check
lock-screen play, pause and seeking while the app is in the background.

Daily Prayers opens the picture library. Try `/prayers?date=2026-12-17&id=angelus` and
`/prayers?date=2026-04-06&id=angelus` to check the seasonal forms and the bells.

Mass starts at the propers. Try `/mass?date=2026-12-25&view=full&mass=1&lang=both` for the
midnight Mass and `/office?date=2026-12-24&hour=vespers&lang=la` for first Vespers. The readers
use the existing books. Missing Mass dates remain unlinked.

### Local checks

From the repository root, the following commands test the preview, build a standalone local copy
under the public path and check its links, readings and audio in Chrome.

```sh
pnpm --filter @oremus/web exec playwright test --config playwright.today.config.ts
OREMUS_BASE_PATH=/oremus/ pnpm --filter @oremus/tv export:preview
pnpm --filter @oremus/web exec playwright test --config playwright.expo-static.config.ts
```

The web export uses the public content and audio checks and writes real files into
`dist/preview-web`. Omit `OREMUS_BASE_PATH` for a site served from the root. This is a preview.
The live website still provides the installable, offline web app. Native previews require the
staged content and OremusAssets module. Test background audio on a phone and remote focus on TV
before switching the release builds.
