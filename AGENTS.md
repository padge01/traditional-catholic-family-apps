# AGENTS.md

The repo-wide instructions for **traditional-catholic-family-apps**; `CLAUDE.md` only imports this file. Each app under
`apps/<name>/` keeps its own `AGENTS.md` for app-specific rules.

Every app here is built so anyone can download and run it on their own Wi-Fi, browser, or TV — never needing a private
home server.

## Hard rules

- **Ask first for anything outward-facing:** pushing, creating a public repo, publishing a release or site, a store
  listing, or installing on a device.
- **Publish-clean from the start:** this repository becomes the public resource as it stands.
  - Every commit uses the repo's local author (`padge01 <47191963+padge01@users.noreply.github.com>`).
  - Never add AI co-author lines or attribution to commits, tags, or docs.
  - Never commit personal email addresses, family names, private hostnames/LAN addresses, secrets, signing keys, or
    home-only media/material.
  - The commit guard (lefthook, installed by `pnpm install`) refuses a commit whose author is not a GitHub noreply
    address, whose message has an AI attribution line, or whose changes hold a secret or a private word. The word
    list lives outside the repo in `~/.config/family-apps/gitleaks.toml`; gitleaks must be installed.
- **Colour is never the only sign:** the maintainer is colour-blind. Always pair colour with a label, shape, icon, or
  high-contrast luminance difference.
- **Packages and components first:** use established packages and standard shadcn/ui + Base UI parts rather than
  hand-rolled UI, focus, popups, sliders, audio players, or scrolling.

## Layout

```
apps/
  oremus/      Traditional Catholic family prayer for the 1962 calendar (see apps/oremus/AGENTS.md)
  storybook/   Picture books read aloud, audiobooks and music (see apps/storybook/AGENTS.md)
  bible/       (to come)
packages/      Shared packages across apps (as needed)
```

## Building screens

- Take the standard part before writing one: shadcn/ui on Base UI (`style: base-vega`), added with
  `npx shadcn@latest add`. Base UI uses `render` instead of `asChild`; a link that looks like a button is a `<Link>`
  with `buttonVariants(...)`.
- Style inside components with Tailwind classes and theme tokens in `app.css`. No hardcoded hex values or ad-hoc global
  CSS in screens; missing colours or sizes go into the tokens first.
- Nothing moves after first paint: reserve final space for images and late content.
- Both phone and computer are first-class: verify every screen at 390 px and 1440 px wide (plus intermediate desktop
  widths), light and dark.

## Checks

- Unit-test logic (dates, liturgical lookups, prayer steps). Verify screens in a real browser and inspect screenshots;
  never test CSS class names.
- Done means: typecheck clean, unit and browser tests passing, zero console errors, screenshots at phone and computer
  width inspected, and the maintainer has seen it.

## Working style

- Build only what was asked, as the smallest piece that can be seen working; a question is not an order to build.
- One decision at a time, with a clear recommendation; no unasked options.
- Report in plain words what changed, what was checked, and what is left.
- Keep instruction files to current facts; replace old text instead of adding to it.
