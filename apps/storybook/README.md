# Storybook

A calm, 100% offline family library of classic read-aloud picture books, chaptered audiobooks (*Stories From God's Holy Book*, *Wee Ones' Bible Stories*), and classical lullabies with fine-art paintings. Runs on Android TV / Fire TV (`?tv`), macOS, Windows, Linux, tablets, and phones.

## Install

Download the latest standalone offline installer from **[GitHub Releases](https://github.com/padge01/storybook/releases/latest)** or open the TV-friendly **[Downloader Hub](https://padge01.github.io/storybook/)**:

- **Android TV / Google TV / Fire TV:** In the **Downloader** app, enter `https://padge01.github.io/storybook/` (or direct APK URL `https://github.com/padge01/storybook/releases/latest/download/storybook.apk`).
- **macOS:** Download the `.dmg` (Apple Silicon `aarch64` or Intel `x64`), drag **Storybook** into Applications, and launch.
- **Windows:** Download and run the `.msi` or `-setup.exe` installer.
- **Linux:** Download the `.AppImage` (or `.deb`), mark executable, and launch.

## Features
- **Shelf (`/`):** Big illustrated covers, per-child reading progress chips, Day/Evening warm paper mode, and clean D-pad TV navigation.
- **Read-Along Picture Books (`/book/[slug]`):**
  - **Read to me:** Word-by-word highlighting synced to human narration with automatic page turns.
  - **I'll read:** Swipe, tap, or use arrow keys to read aloud at your own pace, with optional background music when a book includes a score.
- **Listen & Rest (`/listen`):** Chaptered classic audiobooks and calm classical music powered by Media Chrome scrubbers, sleep timer, and rotating classical/storybook artwork.

## Environment variables (optional self-hosted web mode)
| Variable | Default | Use |
|---|---|---|
| `BOOKS` | `./static/books` | Folder of book directories (`<slug>/book.json`, images, audio, optional `_listen/`). |
| `DATA` | *(unset: browser `localStorage` only)* | Persistent folder for `state.json` to sync child profiles and reading progress across devices. |
| `PORT` | `3000` | HTTP server port for `adapter-node` builds. |

## Build from source
```sh
npm install
npm run dev          # local dev server (reads ./static/books)
npm run check        # svelte-kit sync + svelte-check
npm run build        # production adapter-node build
STORYBOOK_MEDIA=/path/to/books npm run apk   # standalone offline Android TV APK (packages/android-shell)
```

See [CREDITS.md](CREDITS.md) for all Public Domain / CC0 attributions.
