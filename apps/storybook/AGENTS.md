# Storybook

Classic picture books read aloud, with each word lit as it is spoken, plus chaptered audiobooks and calm music. For
the phone, the computer and the TV.

## Layout

```
core/      Shared logic for the website and the TV app: a page's words, where a reading is (Vitest)
content/   The content format (valibot), the shelf rules (shelves.json), and the build that checks a media folder
web/       (to come) the website: React Router, shadcn/ui on Base UI, Tailwind
tv/        (to come) Android TV and Apple TV: React Native through Expo, with react-native-tvos
roku/      (to come) the Roku channel
```

## Content

- **Media is never in git.** A media folder holds one folder per picture book (`book.json`, pictures, the recording)
  and `_listen/` for the audiobooks and music. The home folder and the public folder have the same format; the public
  one simply has fewer books. Never name a home-only book in code, tests, rules or docs.
- `pnpm storybook:content` checks the folder in `STORYBOOK_MEDIA` (default `~/.cache/family-tv-media/storybook`) and
  writes `web/public/content/`: `catalog.json` and `books/<slug>.json`. It writes nothing if any book fails, and it
  prints every problem. Paths in the output are relative to the media folder.
- A page's word times must match its words exactly, split as `core/src/words.ts` splits them; the book builder that
  times the readings splits them the same way.
- Shelves come from `content/shelves.json`: ordered rules by slug prefix, author or slug list, with the last shelf
  taking the rest. A book's own `collection` field is not used.

## Look and use (agreed with the maintainer)

- The family look shared with Oremus: parchment, gold rules, Jacquard titles, the same buttons, icons and focus ring.
  The story words themselves are set in a plain book face, so a child can follow the lit words, including on the TV
  from across the room.
- The front page shows each shelf as a folder: four of its covers in a 2×2 grid, with its name and book count in words
  underneath. Opening a folder goes to its own full page of covers (TV: Back returns to the front page with that
  folder still selected). Books are not all laid out by section on the front page.
- When a book is part-read, one "Carry on" line at the top of the front page goes straight back to it.

## Checks

- `pnpm storybook:test` and `pnpm storybook:typecheck`.
