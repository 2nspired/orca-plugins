# Sunset Drive theme for Orca: design

## Concept
A synthwave sunset dark theme in the mood of a coastal road at dusk: a navy night sky, a magenta
and violet band, and a yellow-to-orange sun. Two wallpapers were used only as a color reference
and are not shipped. Like Kurzgesagt, it should be exciting and bright enough to see clearly while
staying easy on the eyes.

## Goals and non-goals
- Goal: one dark theme for the app, syntax highlighting and the terminal.
- Goal: navy surfaces, a sun-gold highlight, and hot pink, sky blue, sun yellow, orange and violet code.
- Non-goal: shipping or tracing the reference wallpapers. The store images use an original scene.
- Anti-goal: neon text on neon fills, or muddy purple-on-navy text.

## Approach
The same structure as Kurzgesagt: hand-written JSON checked by `scripts/verify-theme.mjs`. Colors
were sampled from the references, then adjusted for contrast.

## Palette
| Role | Hex | From the reference |
|---|---|---|
| Editor background | `#1c1f63` | night sky `#161962`, lifted slightly |
| Sidebar, tab bar | `#141753` | upper sky `#0b104a` |
| Cards, popovers | `#262a78` | ocean `#112190`, toned down |
| Hover, active rows | `#34318f` | ocean toward violet |
| Secondary surface | `#2b2c80` | between card and hover |
| Borders | `#3a3a9a` | |
| Body text / muted text | `#fdf2ff` / `#c2b5ec` | warm white / lilac road lines |
| Highlight (focus, active tab, buttons) | `#ffa526` | the sun, orange-gold |
| Keywords | `#ff5cb8` | sun halo, hot pink |
| Strings | `#ffe46b` | sun core, yellow |
| Functions, links | `#63c5ff` | ocean, sky blue |
| Numbers, constants | `#ffa047` | low sun, orange |
| Types, classes | `#a97cff` | sky band, violet |
| Properties | `#8ff0c8` | mint |
| Comments | `#d59ab8`, italic | lit building edges, dusty rose |
| Selection | `#c792ff` at 30% | sky band |
| Diff markers added / removed | `#6ff0b0` / `#ff4d5e` | mint / tail lights |

## Accessibility
- Every text and code color is at least WCAG 4.5:1 on every surface it appears on, including selections,
  diff rows and line numbers on diff gutters. The lowest is 4.54:1 on the editor background.
- Diff rows, changed words and gutters use the shared teal and rust scheme (see the Kurzgesagt design notes).
- Under simulated color blindness, the worst pair of code colors is ΔE2000 9.2 apart (the minimum is 8).
- APCA (informational): body text Lc 98. The dimmest code color is about Lc 39, the trade-off for a
  vivid palette.

## History
- 0.1: first version, with diff rows in dark green and red.
- 0.2: accessibility pass. Teal and rust diffs. Types moved from `#c792ff` to `#a97cff` and
  properties from periwinkle `#b8c4ff` to mint `#8ff0c8`, because sky-blue functions merged with
  both for color-blind readers (ΔE 1.9 and 3.3).

## Files
- `plugins/sunset-drive-theme/themes/sunset-drive.json`, `terminal/sunset-drive.json`: the theme, edited by hand.
- `docs/sunset-drive-theme/marketing/render.mjs`: the store images.
