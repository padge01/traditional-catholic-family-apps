# @family/android-shell

The one Android TV / Fire TV wrapper for every family app: a full-screen WebView, built into an APK
without Gradle. Each app supplies only its `family-app.json` and `android/res/` (launcher icon and TV banner).

## Build an APK

```sh
cd apps/storybook
npm run apk                     # bundles the static build and media: works with no network
node ../../packages/android-shell/build.mjs . --url http://home.local:8074/?tv
                                # a thin APK that just opens the server version
```

It writes `apps/<app>/android/out/<app>.apk`. It never installs anything; sideload it yourself.
Needs the Android SDK (`ANDROID_HOME`, default `~/Library/Android/sdk`, build-tools 35.0.0, platform 35)
and JDK 17+ (`JAVA_HOME`, default Homebrew `openjdk@21`).

The version code is 1000 + the monorepo's commit count, above every code the old per-app builds used,
so a TV that has an old build accepts the new one as an update (same package id, same key).

## family-app.json

The shells share one file per app, `apps/<app>/family-app.json`:

```json
{
	"name": "Storybook",
	"background": "#1c1814",
	"bundle": {
		"exclude": ["books"],
		"media": [{ "env": "STORYBOOK_MEDIA", "default": "~/.cache/family-tv-media/storybook", "to": "media", "exclude": ["_tv"] }]
	},
	"android": { "package": "home.storybook.tv", "port": 18074 }
}
```

The APK bundles the app's static build (`npm run build:offline`) and the `bundle.media` folders, which
live outside git (see `@family/web-shell/stage`). `android.start` (default `/?tv`) is the first page;
`background` shows while it loads; the launcher label is `shortName` or `name`.

## Signing

Use your own key, kept outside the repo, from the environment:

```sh
ANDROID_KEYSTORE=~/.android/storybook-tv.keystore ANDROID_KEYSTORE_PASS=… npm run apk
```

or from `~/.config/family-apps/android-signing/<app>.env` (mode 600) with the same lines:

```sh
ANDROID_KEYSTORE=~/.android/storybook-tv.keystore
ANDROID_KEYSTORE_PASS=…
ANDROID_KEY_ALIAS=tv
ANDROID_KEY_PASS=…
```

Keep the key: Android only accepts an update signed with the same key. To make a new one:
`keytool -genkeypair -keystore ~/.android/<app>-tv.keystore -alias tv -keyalg RSA -keysize 2048 -validity 10000`.

## What the shell does

- Full screen, immersive, keeps the screen on, autoplay allowed, OK/Enter click the focused element.
- Launchers: Android TV / Fire TV (`LEANBACK_LAUNCHER`, banner) and phones/tablets (`LAUNCHER`, icon).
- **Back**: asks the page first through `window.familyTv.back()` (set by `@family/tv-kit`'s `<TvKit>`).
  `"handled"` (closed an overlay, paused, went back a screen) → nothing more; `"exit"` (on the home
  screen) → the app closes. A page without tv-kit: `canGoBack() ? goBack() : finish()`.
- Bundled builds are served from `assets/www` by a tiny local HTTP server on `127.0.0.1:<port>`
  (`LocalServer.java`), because WebView's asset loader cannot answer the Range requests that audio and
  video seeking need. With `--url` there is no local server.
- If the page fails to load, a plain message shows; OK retries.
