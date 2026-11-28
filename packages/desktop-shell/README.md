# @family/desktop-shell

The one desktop wrapper (Tauri 2) for every family app: macOS, Windows and Linux, no paid code
signing (the system's "unknown developer" warning shows once, on first launch), and quiet updates
from GitHub Releases signed with our own updater key.

Each app supplies only its `family-app.json` (name, `desktop.identifier`, `desktop.releases`) and
`static/icon-512.png`. Nothing desktop-specific lives in the app.

## Build

```sh
node packages/desktop-shell/build.mjs apps/storybook        # this machine's installers
node packages/desktop-shell/build.mjs apps/storybook --stage  # stage only (CI)
```

Needs Rust (`rustup`). Installers land in `src-tauri/target/release/bundle/`. Staging:

1. builds the app's static version (`npm run build:offline`) and copies it, with the media from
   `bundle.media`, to `src-tauri/www/` (bundled as files, not embedded in the program);
2. makes every icon size from `static/icon-512.png` (`tauri icon`);
3. writes `src-tauri/app.conf.json`: product name, identifier, version `3.<commit count>.0`, and the
   update feed `https://github.com/<desktop.releases>/releases/latest/download/latest.json`, which
   `tauri build --config` merges over the shared `src-tauri/tauri.conf.json`.

## The program

`src-tauri/src/main.rs` (about 60 lines, the same for every app):

- serves `www/` on a loopback port with tower-http's `ServeDir` (Range requests for audio and video
  seeking, which Tauri's own protocol does not give files on disk), plus SvelteKit's `page.html` files;
- opens one window titled with the app's name; the page has no access to Tauri APIs;
- checks for an update in the background (`tauri-plugin-updater`), installs it, and the new version
  opens next time (on Windows the installer restarts it).

## Updates and the key

`tauri.conf.json` holds the updater's public key. The private key and its password are outside the
repo, in `~/.config/family-apps/tauri-updater.key` and `tauri-updater.password` (mode 600), used for
local builds. For CI, add them as repository secrets `TAURI_SIGNING_PRIVATE_KEY` (the key file's
contents) and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. Keep the key: updates signed with another key
are refused by installed apps.

## CI

`.github/workflows/desktop.yml` builds one app for macOS (Apple silicon and Intel), Windows and Linux
and publishes the installers and `latest.json` to `desktop.releases` (the app's public repo), using
`tauri-apps/tauri-action`. Run it from the Actions tab or push a tag `<app>-v<anything>`. It also needs
`RELEASES_TOKEN`, a token that may write releases there. Media come from an optional release asset
`<app>-public-media.tar.gz` on the tag `media` of that repo: only public-domain media go there.
