# Oremus for Roku

Native 1280×720 SceneGraph/BrightScript app. From this directory, with Node 24 and the repository dependencies installed:

```sh
npm --prefix tools ci --workspaces=false --ignore-scripts
npm --prefix tools run build
npm --prefix tools test
```

Leave `OREMUS_CONTENT_URL` unset for the offline build. For streaming, first create the [TV content export](../tv/README.md#connected-edition), then set the same versioned HTTPS URL before building: `https://padge01.github.io/traditional-catholic-family-apps/oremus/<version>` for the public site. The app reads recordings and pictures from the website's copy one folder up, and books from there or the edition's own folder. The build verifies the corresponding local `../tv/dist/content/<version>` inventory and public recordings. BrighterScript checks and packages `out/oremus.zip`; the build rejects ZIPs at or above 4,000,000 bytes. This is a development archive, not a signed store package. Nothing is uploaded or installed by the build.

## What works offline

- Today opens on the Roku's local date, clamped to the 5,479 days of the 2026–2040 US SSPX Ordo. Browse by day or month. The stories, named colours, picture notes and small paintings are packaged.
- Gospel and Collect uses the same English selections as Today on the web: a Gospel on all 5,479 days and a Collect on all but the 15 Good Fridays, which have none.
- The three Rosary sets follow the TV step order, with a dated meditation at each decade, family notes with a dated line for the children, and the month's closing prayers. The 20 family prayers change with the season. Both readers offer English, Latin and selected Irish texts with English fallback notices. The Jesse Tree has 25 readings.

## Connected edition

- Mass opens to the propers. Choose the full order or another form where available. Every date has a Mass; [55 are put together from two sources](../CONTENT-REVIEW.md). The Divine Office opens to Lauds and offers all eight hours, keeping the Roman title and rank. Both readers offer English and Latin.
- Opening a book requests the Mass file, full-order dictionary pages or the Office month and the two shared books it names over HTTPS. A background task checks each response against the active edition's SHA-256 inventory before decoding it. A failed download offers OK to retry; Back leaves the reader. There is no persistent book cache.
- Larger pictures load over local previews. The seventeen chants, the sung Latin Rosary and bells stream on demand; no recordings are bundled. Options (✱) offers the Rosary in either voice, Verbum Gloriae or the Gregorian Chant monastic choir, and the reader follows the chosen voice. The sung arrangements follow beads, not individual words. Continue manually after the closing prayer. See Sections → Recording credits for sources and licences.
- At launch the app checks for [compatible content updates](../tv/UPDATES.md) in the background. A verified change is used on a subsequent launch if still cached. Roku's cache is temporary: after a reboot or eviction the app can revert to its packaged books and check again. A host or code change requires a new package. A placeholder hostname only tests packaging, not delivery.

## Remote

- **Today:** Left / Right changes the date, OK switches story and picture note, Down switches Day / Evening. Up or Options (✱) opens Sections. Back closes the note, returns from another date to today, then exits.
- **Calendar:** use the arrows to preview a day and OK to open it. Rewind / Fast Forward changes month; ✱ opens the month list. Brackets mark focus and an asterisk marks today.
- **Readers:** Up / Down scrolls. Right or OK advances, Left goes back one step and OK on the last step finishes. ✱ opens jumps, language, book-specific choices, themes and Sections. Back closes a menu or note, then returns to the selected date.
- **Audio:** select a track in Sections → Chant. Play/Pause controls chant on Today, the sung Rosary on timed steps or the bells on the corresponding prayer. Opening Rosary options pauses the recording. Moving manually stops it; press Play to start at the selected bead.

## Verification

Run the build and tests for each edition; each build replaces `out/channel` and `out/oremus.zip`. Tests compare all dates, meditations and children's lines to the shared sources, exercise BrightScript with simulated remote events and audio positions, and decode Christmas propers, full orders and all eight hours from local fixtures. These checks do not render SceneGraph or exercise live networking.

With permission, check launch, overscan, long readings, Irish glyphs, navigation, focus, both themes, midnight and year changes on a Roku. Test offline launch and network interruption, a failed book followed by retry, image fallback, HTTPS audio, seeking and bead timing. Complete the [submission checklist](../store/README.md) before release.
