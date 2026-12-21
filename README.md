# Traditional Catholic Family Apps

Apps for praying and reading together at home, by the traditional (1962) calendar. Each one runs on your own computer,
your own Wi-Fi or your own TV, with no account. Oremus also has a connected TV edition that streams audio and larger paintings.

| App | What it is |
| --- | --- |
| [Oremus](apps/oremus/README.md) | Family prayer for the 1962 calendar: the day's feast, picture and children's story, the Mass and Divine Office in Latin and English, the Rosary, the Jesse Tree in Advent and daily prayers. Installable website, native TV app targeting Android TV, Fire OS and Apple TV, and a [Roku app](apps/oremus/roku/README.md) that loads Mass and Office on demand. |
| Storybook (`apps/storybook`) | Picture books read aloud with each word lit as it is read, with audiobooks and calm music, from your own library of books. |

## Running it

You need [Node.js](https://nodejs.org) 24 and [pnpm](https://pnpm.io) 10.

```bash
pnpm install
pnpm oremus:dev        # Oremus at http://localhost:5295
pnpm oremus:build      # a static site in apps/oremus/tv/dist/web, to put on any web server
```

Each app's own README says more, including how to run it on a home server.

## Support

<a href="https://ko-fi.com/padge01"><img src="pages/site/assets/ko-fi.png" width="25" height="20" alt=""> Buy me a coffee on Ko-fi</a>. All donations go to my parish church.

## Website

GitHub Pages serves [traditionathome.com](https://traditionathome.com/). The workflow deploys with each Oremus
release and can also publish website updates from `main`. `pnpm pages:build` assembles it locally
into `build/pages`, and `pnpm pages:check` checks it as Pages serves it. See
[hosting and content updates](apps/oremus/tv/UPDATES.md).

### Website statistics

The Pages build uses self-hosted [Plausible Community Edition](https://github.com/plausible/community-edition)
on `https://traditionathome.com` only. The Pages workflow uses the public `PLAUSIBLE_EVENT_URL` repository
variable for collection. Keep dashboard credentials out of this URL. Local builds use a reserved test domain.
To reproduce the dashboard, register the domain in Plausible and create the following
[custom event goals](https://plausible.io/docs/custom-event-goals) with these exact names.

- `Demo started` and `Demo finished` count playback starts and reaching the end of the demo.
- `Android TV download click` and `Roku download click` count clicks on the two package links.
- `Oremus web install` counts browser `appinstalled` notifications. Some browsers, including Safari on iPhone,
  do not report these installations.

The dashboard also has pageview goals for `/oremus/` and `/install/oremus/`.
Use the Pages report for `/`, `/install/oremus/` and `/oremus/`. Each fresh Oremus web load counts once
under `/oremus/`, including deep links. Prayer navigation, dates and reading positions stay out of the report.
The [client module](apps/oremus/web/scripts/visits.ts) uses the official npm tracker without a dashboard key.
The TV apps and local copies send no events. `pnpm pages:check` intercepts the analytics requests locally.

## Contributing

Commits pass a guard ([lefthook](https://lefthook.dev), installed by `pnpm install`) that needs
[gitleaks](https://github.com/gitleaks/gitleaks): it refuses secrets, and asks that commits use a GitHub noreply
address. `AGENTS.md` holds the rules the code is written to.

## Licence

The code and the text written for these apps are under the [MIT + NO CLAUDE licence (`MITNC-1.0`)](LICENSE). Material from others (the
calendar, the Missal's texts, the pictures, the fonts) keeps its own terms, set out in each app's README.
