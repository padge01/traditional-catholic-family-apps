# Hosting and content updates

Publishing an Oremus release on GitHub deploys the site. Get approval for releases, device installs and store
submissions. Clear the [content, privacy and store checks](../store/README.md) before distributing the files.

## What changes on an installed app

- **Connected TV builds with this updater:** on cold start, read the newest valid cached edition or the bundled
  edition. Check the installed version's update pointer in the background. Download a newer revision, check its
  size, SHA-256 and format, and use it on a subsequent cold start. No network wait or text swap during prayer.
  Two cache generations allow fallback. Cache loss returns the app to its bundle until it can fetch again;
  [Roku cache storage](https://developer.roku.com/dev/docs/file-system) is temporary, including across reboots.
- **Data only:** eligible changes include calendar, stories, family prayer texts, Mass and Office data and
  replacement pictures at existing paths. Roku still loads Mass and Office online. Previews, embedded bells, code,
  recordings, host, interface, compiled prayer sequences, cues, notices and incompatible data changes need new packages.
  Do not treat a successful export as proof that a compiled text changed in an existing app.
- **Older installs and offline editions:** no update checks. Ship a new package for the first updater or any
  code change. Use each store's release process and preserve its app identity and signing continuity. A GitHub
  push does not deliver app binaries. For manual installs, provide a replacement package.
- **Website and home-screen app:** each deploy replaces the whole website. Reopen after closing old tabs to allow
  the waiting service worker to activate. Previously read books can be used offline; recently viewed paintings
  may show their cached copy while refreshing. Website updates do not depend on TV pointers.

## The site

Everything is served by GitHub Pages from this repository, at the custom domain `https://traditionathome.com/`
(DNS at Namecheap; the old `padge01.github.io/traditional-catholic-family-apps/` address redirects there).
`pnpm pages:build` assembles it into `build/pages`; the [Pages workflow](../../../.github/workflows/pages.yml) builds
and deploys the same thing when an Oremus release is published.

| Path | What it is |
| --- | --- |
| `index.html`, `install/oremus/`, `privacy.html`, `404.html`, `site.css` | The suite's front page, Oremus's install page, privacy policy and plain "not found" page ([pages/site](../../../pages/site)) |
| `oremus/` | The website, built for this folder (`OREMUS_BASE_PATH`); its `media/` and `content/` are the one copy of every recording, picture and book for the website, TV and Roku |
| `oremus/<version>/manifest.json` | The inventory of the current edition and of every recorded older one |
| `oremus/<version>/content/…` | Only the books of an older edition that differ from the website's, taken from git at the commit it was recorded on |
| `oremus/updates/v1/<baseline>/` | `native.json` and `roku.json`, the update pointers, and the patches they name |

A connected TV or Roku package is built with `OREMUS_CONTENT_URL` set to
`https://traditionathome.com/oremus/<version>`. It reads recordings and pictures from
`oremus/media/`, and books from `oremus/content/` or else `oremus/<version>/content/`, using whichever copy matches its
edition's SHA-256.

The records live in `apps/oremus/tv/published`: `editions/<version>.json` (the commit and both inventories) and
`updates/v1/<baseline>/{native,roku}.json` (the pointers). They are committed with each release and never edited.
The site build makes every patch again from them and stops if one differs, if the website no longer matches the
current edition, or if an older edition's recording has changed. So:

- **Recordings never change in place.** To change one, give it a new file name in a new edition.
- **Pictures may be replaced in place.** Every edition then shows the site's copy over its packaged preview.
- **Books may change freely.** An older edition's copy is kept in its own folder.
- **Retiring an edition** means deleting its record and its pointers. Do it when a new package ships: installs of
  the retired edition's packages then need that package.

### Size and traffic

GitHub Pages refuses a site over 1 GB. `pnpm pages:build` prints the size of each part, fails over 1,000,000,000
bytes and warns over 850,000,000. The site is about 276 MB (263 MiB), including 147 MB of recordings and a 15.7 MB
homepage demo that loads on request. The current edition adds only its 0.2 MB inventory. Each older edition kept adds only its changed
books: at most about 42 MB if every book changed.

Pages also has a soft limit of about 100 GB of traffic a month. That is roughly 700 complete **Save all audio**
downloads on TVs.

### What GitHub Pages cannot do

- **No headers of our own.** Every file is cached for 10 minutes (`max-age=600`), so a new pointer or a fix
  reaches devices up to 10 minutes late. There is no `no-store` for pointers and no immutable caching for content.
  A device holding a cached pointer can ask for a patch the new deploy has dropped; it gets a 404 and tries again
  at its next launch. Pages sends `Access-Control-Allow-Origin: *`, serves byte ranges, and sets content types by
  file extension.
- **No redirects or rewrites.** A folder asked for without its final slash moves to it (`301`). Any other missing
  address gets `404.html` with status 404. Every Oremus page is prerendered to its own file, so none needs a rewrite.
- **Every deploy replaces the whole site.** The previous web build's hashed files are gone. An open tab from that
  build may fail to load a part until it is reloaded. Installed copies are served by their service worker.
- **No staging site.** `pnpm pages:serve` serves `build/pages` on loopback as Pages does. Devices can only be
  rehearsed against the live site.
- **Not signed.** SHA-256 detects corruption, not a compromised publisher or account.

## Release in order, only after approval

### 1. Build and verify locally

Use a clean checkout of `main` with Node 24, pnpm 10 and the repository dependencies. Start at the repository root:

```sh
unset OREMUS_INCLUDE_LOCAL_AUDIO OREMUS_CONTENT_URL OREMUS_BASE_PATH
pnpm oremus:release
npm --prefix apps/oremus/roku/tools ci --workspaces=false --ignore-scripts
pnpm pages:build
```

The build prints the edition's 16-character `version`.

### 2. Record the edition

Record the edition and prepare updates from each older recorded edition (`ls apps/oremus/tv/published/editions`).
Each update's release number must be higher than that baseline's last one, including for a rollback:

```sh
cd apps/oremus/tv
pnpm prepare-update "$version" "$version" 1
pnpm prepare-update "$older" "$version" "$revision"   # for each older edition still installed
cd ../../..
git add apps/oremus/tv/published
git commit -m "Oremus: record edition $version"
pnpm pages:build --release
pnpm pages:check
```

`pnpm pages:check` serves the site on loopback as Pages does. It checks the connected Roku and TV builds, then reads
every file each edition's packages read and compares SHA-256, byte ranges, patches and pointers. Next it runs the
browser checks. These cover the front page, every section with and without the final slash, deep links, a real 404
for unknown pages and missing files, offline reopening from the folder, recordings playing and seeking, and
screenshots at 390 and 1440 px in light and dark. Look at the screenshots in
`apps/oremus/web/test-results/github-pages`.

Each patch holds every difference from its baseline, so a TV can skip releases. A patch over 8 MiB (TV) or
2 MiB (Roku), or a change the checks refuse, needs new packages. Never loosen the checks to force a release.

### 3. Build the packages

Build the packages on that commit with the edition's address:

```sh
export OREMUS_CONTENT_URL="https://traditionathome.com/oremus/$version"
```

- **Android TV:** follow [Android releases](ANDROID.md). The sideloaded package becomes `oremus.apk`.
- **Roku:** run `npm --prefix apps/oremus/roku/tools run build` and `test`. Then rename `out/oremus.zip` to
  `oremus-roku.zip`.

A data-only release, with no new packages, attaches the previous `oremus.apk` and `oremus-roku.zip` again: their
installs update themselves from the new pointers.

### 4. Tag and release

Push the commit and an `oremus-v…` tag on it. Publish a GitHub release from that tag with both files attached and
**Set as the latest release** checked (`gh release create oremus-vX.Y.Z oremus.apk oremus-roku.zip --latest`).
The install page and Downloader code 6656097 fetch `releases/latest/download/oremus.apk`. A later Storybook release
must not be marked latest.

### 5. The Pages workflow deploys

Publishing the release starts the [Pages workflow](../../../.github/workflows/pages.yml). It needs no secrets.

1. It refuses to run unless the tag is an Oremus release, that release is the latest, and it carries both files.
2. It runs the release checks and builds the site. The build refuses an edition that is not recorded.
3. It runs `pnpm pages:check`, then deploys.

To deploy again, run the workflow by hand from the same tag; it refuses any tag that is not the latest release.

For an approved website-only update, push to the public repository and run **GitHub Pages → Run workflow** on
`main`. The commit must be the current tip, include the latest Oremus release and keep its published TV inventories
and update pointers unchanged. The workflow checks both existing downloads and runs the same release and site tests.
Installed TV apps keep their current binaries.

### 6. Check the live site

```sh
site=https://traditionathome.com
curl -sI "$site/oremus/media/sounds/rosary-gregorian.m4a" | grep -i '^content-type'   # audio/mp4
curl -s -o /dev/null -r 1-16 -w '%{http_code} %header{content-range}\n' "$site/oremus/media/sounds/rosary-gregorian.m4a"   # 206 bytes 1-16/…
curl -sIL "https://github.com/padge01/traditional-catholic-family-apps/releases/latest/download/oremus.apk" | grep -i '^location'   # the new tag's asset
curl -sI https://aftv.news/6656097 | grep -i '^location'   # Downloader's code leads to releases/latest/download/oremus.apk
pnpm --filter @oremus/tv verify-host "$version" --live
```

`verify-host --live` reads every file of every edition from the live site and compares the live pointers with the
committed ones. Then, on a phone and a computer, open the site and check **About** for the new build. Reopen it
offline. Play and seek a recording. Open the install page's download links.

**Rollback:** never deploy an older tag or lower a release number. Make a new commit that restores the good
content. Prepare its updates from every installed baseline with a higher release number, then release it as above.
If the content is identical to an earlier edition's, the version is the same and the updates point back to it.

## Before the first deploy

- In **Settings → Pages**, set the source to **GitHub Actions**. The first deploy replaces the whole old site,
  Oremus v1 and Storybook v1 included. The `gh-pages` branch is then no longer served.
- In **Settings → Environments → github-pages**, allow tags matching `oremus-v*` to deploy. By default only the
  main branch may deploy.

## Device rehearsal

After permission, use the live site and an actual Google TV, Fire OS device and Roku, before announcing the release.
Record each result:

1. Open offline, then online. Check the request path and confirm startup never waits for a response. Use an
   approved, visibly different correction. Leave the Rosary open while downloading; verify no step or text moves.
2. Fully quit and reopen. Check the change, seasonal prayer, painting, audio seek, Mass and Office. Skip one
   revision and repeat. Interrupt a transfer, offer a damaged payload, and check the last valid edition survives.
3. Rehearse a higher-revision rollback, cache eviction and reboot. Verify bundled fallback and subsequent recovery.
   Confirm Roku can read its temporary cache on relaunch and check the device's SHA-256 and TLS behaviour.
4. Separately test a signed package upgrade over the previous store build. Confirm the new baseline and that
   an old cached patch cannot apply to it. Local builds, browser tests and interpreter tests do not prove this.
