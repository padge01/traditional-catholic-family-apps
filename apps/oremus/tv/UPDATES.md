# Hosting and content updates

Nothing here publishes automatically. Get approval for hosting, uploads, device installs and releases.
Clear the [content, privacy and store checks](../store/README.md) before distributing the files.

## What changes on an installed app

- **Connected TV builds with this updater:** on cold start, read the newest valid cached edition or the bundled
  edition. Check the installed version's update pointer in the background. Download a newer revision, check its
  size, SHA-256 and format, and use it on a subsequent cold start. No network wait or text swap during prayer.
  Two cache generations allow fallback. Cache loss returns the app to its bundle until it can fetch again;
  [Roku cache storage](https://developer.roku.com/dev/docs/file-system) is temporary, including across reboots.
- **Data only:** eligible changes include calendar, stories, family prayer texts, Mass and Office data and
  replacement media at existing paths. Roku still loads Mass and Office online. Previews, embedded bells, code,
  host, interface, compiled prayer sequences, cues, notices and incompatible data changes need new packages.
  Do not treat a successful export as proof that a compiled text changed in an existing app.
- **Older installs and offline editions:** no update checks. Ship a new package for the first updater or any
  code change. Use each store's release process and preserve its app identity and signing continuity. A GitHub
  push does not deliver app binaries. For manual installs, provide a replacement package.
- **Website and home-screen app:** deploy a complete new web build. Reopen after closing old tabs to allow
  the waiting service worker to activate. Previously read books can be used offline; recently viewed paintings
  may show their cached copy while refreshing. Website updates do not depend on TV pointers.

## Prepare locally

Use a clean checkout, Node 24 and the repository dependencies. Start at the repository root. The example host
is deliberately unusable; substitute the approved media origin before any deployment or device trial.

```sh
unset OREMUS_INCLUDE_LOCAL_AUDIO OREMUS_CONTENT_URL
pnpm oremus:release
npm --prefix apps/oremus/roku/tools ci --workspaces=false --ignore-scripts
cd apps/oremus/tv
pnpm export-content
```

Set `target` to the 16-character directory name printed by the export. Set `baseline` to the version **inside
the installed package**, not the last update. For the first release, use the same value for both and revision 1.

```sh
target=2f8e5c214a4f2bfb
baseline=$target
revision=1
export OREMUS_CONTENT_URL="https://media.example.invalid/oremus/$target"
npm --prefix ../roku/tools run build
npm --prefix ../roku/tools test
pnpm prepare-update "$baseline" "$target" "$revision"
pnpm prepare-site
```

Archive `dist/content/<version>`, `dist/roku/<version>`, the matching source revision and the current
`dist/updates/v1/<baseline>` privately outside disposable build directories. The connected Roku build creates
the compact snapshot. Do not replace a snapshot with a different build under the same version. Restore prior
snapshots and pointers on a fresh machine. Repeat `prepare-update` for every supported installed baseline.
Each patch contains all differences from that baseline, so a user can skip releases. The release number must
increase for changes, including rollback. A rejected change or a patch over 8 MiB native or 2 MiB Roku requires
a new package. Do not relax the checks to force a release.

## Publish in order, only after approval

Keep source and downloads on GitHub. The proposed split uses Cloudflare Pages at the website root and an R2
bucket on a dedicated HTTPS domain. The largest recordings exceed the [Pages file limit](https://developers.cloudflare.com/pages/platform/limits/).
Configure [CORS](https://developers.cloudflare.com/r2/buckets/cors/) for the website origin, GET and HEAD,
including Range and the response headers needed for seeking. Serve `.m4a` as `audio/mp4` and support byte ranges.
TV requests must work without login or redirects. Restrict writes: SHA-256 detects corruption, not a compromised
publisher or host. These are not digitally signed updates.

1. Copy only `dist/content/<target>/` to `/oremus/<target>/`, including its manifest and notices. Copy the two
   `<sha256>.json` payloads referenced by the prepared pointers to `/oremus/updates/v1/<baseline>/`. Cache these
   files as immutable. Keep older versions and payloads reachable. Never upload the whole `dist`, development
   public directories, signing files or the private Roku snapshots.
2. Run `pnpm verify-host "$baseline"` with `OREMUS_CONTENT_URL` set to the approved **target** URL. This fetches
   the whole export, compares every digest, tests audio range responses and checks both hosted payloads. It does
   not contact the mutable pointers. Stop on failure.
3. Replace `native.json` and `roku.json` last in `/oremus/updates/v1/<baseline>/`, with `Cache-Control: no-store`
   and no CDN override. Check `pnpm verify-host "$baseline" --live` for every baseline. This downloads the export
   again. Compare the live revision with the release record before the next rollout.
4. Deploy only the directory printed by `pnpm prepare-site` to Pages. It omits the recordings and supplies exact
   [audio redirects and page rewrites](https://developers.cloudflare.com/pages/configuration/redirects/).
   Check direct entry to all sections, a real 404 for missing assets, streaming and seeking through the website,
   offline reopening and the new build in About. The host verifier does not test browser CORS or Pages routing.

**Rollback:** set `target` and `OREMUS_CONTENT_URL` to the retained good edition. Keep the original installed
`baseline`. Prepare both patches with a higher revision than any previously offered, verify and switch as above.
Targeting the installed baseline produces an empty overlay. Never overwrite an immutable object or simply point
back to a smaller revision. Restore the previous website deployment separately.

## Device rehearsal

After permission, use a staging origin and an actual Google TV, Fire OS device and Roku. Record each result:

1. Open offline, then online. Check the request path and confirm startup never waits for a response. Use an
   approved, visibly different correction. Leave the Rosary open while downloading; verify no step or text moves.
2. Fully quit and reopen. Check the change, seasonal prayer, painting, audio seek, Mass and Office. Skip one
   revision and repeat. Interrupt a transfer, offer a damaged payload, and check the last valid edition survives.
3. Rehearse a higher-revision rollback, cache eviction and reboot. Verify bundled fallback and subsequent recovery.
   Confirm Roku can read its temporary cache on relaunch and check the device's SHA-256 and TLS behaviour.
4. Separately test a signed package upgrade over the previous store build. Confirm the new baseline and that
   an old cached patch cannot apply to it. Local builds, browser tests and interpreter tests do not prove this.
