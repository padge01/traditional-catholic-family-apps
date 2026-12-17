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
pnpm oremus:dev        # Oremus at http://localhost:5173
pnpm oremus:build      # a static site in apps/oremus/web/build/client, to put on any web server
```

Each app's own README says more, including how to run it on a home server.

## Support

<a href="https://ko-fi.com/padge01"><img src="pages/site/assets/ko-fi.png" width="25" height="20" alt=""> Buy me a coffee on Ko-fi</a>. All donations go to my parish church.

## Website

GitHub Pages serves [traditionathome.com](https://traditionathome.com/). The workflow deploys with each Oremus
release and can also publish website updates from `main`. `pnpm pages:build` assembles it locally
into `build/pages`, and `pnpm pages:check` checks it as Pages serves it. See
[hosting and content updates](apps/oremus/tv/UPDATES.md).

## Contributing

Commits pass a guard ([lefthook](https://lefthook.dev), installed by `pnpm install`) that needs
[gitleaks](https://github.com/gitleaks/gitleaks): it refuses secrets, and asks that commits use a GitHub noreply
address. `AGENTS.md` holds the rules the code is written to.

## Licence

The code and the text written for these apps are under the [MIT licence](LICENSE). Material from others (the
calendar, the Missal's texts, the pictures, the fonts) keeps its own terms, set out in each app's README.
