# Kurzgesagt theme for Orca: design

## Concept
A bright night-sky dark theme based on the look of the "Kurzgesagt Inspired" Chrome theme: deep
indigo surfaces with saturated, cheerful accents. The interface should feel exciting and be bright
enough to see clearly, while staying comfortable over long sessions. Fan-made, not affiliated
with Kurzgesagt.

## Goals and non-goals
- Goal: one dark theme covering the app, syntax highlighting and the terminal.
- Goal: indigo surfaces from the Chrome theme, plus bright, saturated accents.
- Goal: easy to tweak. Every color is a plain hex value in a JSON file.
- Non-goal: a light variant.
- Anti-goal: muddy purple-on-purple text, or neon that tires the eyes after an hour.

## Approach
Hand-written plugin files (`themes/kurzgesagt.json`, `terminal/kurzgesagt.json`) checked by
`scripts/verify-theme.mjs`. This is the simplest approach, and every color is easy to find.
Alternatives considered: forking an existing palette with build scripts (too heavy for one theme),
and a terminal-only theme (leaves the app and code untouched).

## Palette
| Role | Hex | Source |
|---|---|---|
| Editor background | `#24166e` | between the Chrome frame `#210058` and the new-tab page `#010042` |
| Sidebar, tab bar | `#1b0f5a` | deeper indigo |
| Cards, popovers | `#2f1a85` | brighter Chrome frame |
| Hover, active rows | `#3d24a3` | toward the Chrome toolbar `#360089` |
| Secondary surface (outline buttons, key hints) | `#33208f` | between card and hover |
| Borders | `#4330a8` | |
| Body text / muted text | `#f3eeff` / `#b3b0ec` | near-white with a violet lean / brightened inactive-tab text |
| Highlight (focus, active tab, buttons) | `#fca503` | Chrome active-tab gold |
| Keywords | `#ff4f8b` | hot pink |
| Strings | `#9ef25a` | lime |
| Functions, links | `#3ee0d0` | teal |
| Numbers, constants | `#ffc09a` | peach |
| Types, classes | `#f08a30` | orange |
| Properties | `#b9a6ff` | violet |
| Comments | `#aaa6e6`, italic | soft lavender |
| Selection | `#936efa` at 33% | Chrome bookmark violet |
| Diff markers added / removed | `#7ee05a` / `#ff4f6d` | |

Terminal: background `#24166e`, foreground `#f3eeff`, cursor `#fca503`. ANSI colors reuse the
accents (red `#ff4f6d`, green `#8ee05a`, yellow `#ffc93c`, blue `#6c8cff`, magenta `#ff5fb0`,
cyan `#3ee0d0`), with lighter bright variants.

## Accessibility
- Every text and code color is at least WCAG 4.5:1 on every surface it appears on, including selections,
  diff rows and line numbers on diff gutters. The lowest is 4.66:1 on the editor background.
- Diff rows, changed words and gutters use the teal and rust scheme shared by the dark themes: added
  `#002929d9` / `#155056d9` / `#00545cd9`, removed `#471800d9` / `#733926d9` / `#853700d9`.
- Under simulated color blindness, the worst pair of code colors is ΔE2000 9.7 apart (the minimum is 8).
- APCA (informational): body text Lc 94. The dimmest code color is about Lc 40, below APCA's Lc 60
  guidance. That is the trade-off for a vivid palette.

## History
- 0.1: first version. In use it felt too dark.
- 0.2: brighter surfaces and muted text. Diff rows changed from tints to dark, nearly solid fills,
  because the tints pushed code colors below 4.5:1.
- 0.3: catalog release. 0.3.1 made line numbers readable on diff gutters (the bright gutters measured 1.2:1).
- 0.4: accessibility pass. Teal and rust diffs replaced green and red, which merged for deuteranopia
  (ΔE 5). Numbers moved from yellow to peach and types to a deeper orange, because lime strings and
  yellow numbers looked identical (ΔE 3.4).

## Files
- `plugins/kurzgesagt-theme/themes/kurzgesagt.json`, `terminal/kurzgesagt.json`: the theme, edited by hand.
- `docs/kurzgesagt-theme/marketing/render.mjs`: the store images.
