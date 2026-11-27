# Cretaceous theme for Orca: design

## Concept
A prehistoric dusk dark theme, warm where Kurzgesagt and Sunset Drive are cool. It is based on a
dinosaur wallpaper with a crimson sky, a teal T. rex, plum shadows, a gold horizon and a mint lake.
The wallpaper was only a color reference and is not shipped. The name avoids film trademarks.

## Goals and non-goals
- Goal: one dark theme for the app, syntax highlighting and the terminal.
- Goal: deep plum surfaces (not red, so the theme stays easy on the eyes) and a teal highlight.
- Goal: red keeps its usual meaning. It is reserved for errors and removed lines; keywords are coral.
- Anti-goal: a wall of pinks, or purple-on-purple text.

## Approach
The same structure as Kurzgesagt: hand-written JSON checked by `scripts/verify-theme.mjs`. Colors
were sampled from the reference, then adjusted for contrast. Teal was chosen as the highlight
over crimson, so focus rings, the active tab and buttons stay calm.

## Palette
| Role | Hex | From the reference |
|---|---|---|
| Editor background | `#3d1a48` | plum shadows `#2a0e22`, lifted |
| Sidebar, tab bar | `#2e1236` | darker foliage |
| Cards, popovers | `#4c1f57` | wine clouds |
| Hover, active rows | `#612a6b` | wine toward violet |
| Secondary surface | `#55235f` | between card and hover |
| Borders | `#6a3373` | |
| Body text / muted text | `#fbefe4` / `#d9b3c6` | bone / mauve, lightened |
| Highlight (focus, active tab, buttons) | `#47d6c4` | dinosaur teal |
| Keywords | `#ff6f78` | coral sky |
| Strings | `#ffcf6b` | gold horizon |
| Functions, links | `#4fd8c8` | teal |
| Numbers, constants | `#ff9a3c` | orange sand |
| Types, classes | `#b98aff` | purple sky corner |
| Properties | `#9fd4ff` | sky |
| Operators | `#ffb08a` | peach |
| Comments | `#c9b39f`, italic | sandstone |
| Errors | `#ff6b75` | crimson |
| Selection | `#d9b0ff` at 30% | lavender |
| Diff markers added / removed | `#6ee7b7` / `#ff4d5e` | mint lake / crimson |

## Accessibility
- Every text and code color is at least WCAG 4.5:1 on every surface it appears on, including selections,
  diff rows and line numbers on diff gutters. The lowest is 5.29:1 on the editor background.
- Diff rows, changed words and gutters use the shared teal and rust scheme (see the Kurzgesagt design notes).
- Under simulated color blindness, the worst pair of code colors is ΔE2000 8.0 apart (the minimum is 8).
- APCA (informational): body text Lc 95. The dimmest code color is about Lc 45, the trade-off for a
  vivid palette.

## History
- 0.1: first version.
- 0.2: readability pass. Contrast already passed; the problem was colors that looked alike. There
  were too many pinks and the background was darker than the other themes. The background moved
  from `#34153c` to `#3d1a48`, properties became sky blue, operators peach and comments sandstone.
- 0.3: accessibility pass. Teal and rust diffs. Types, numbers and keywords were adjusted where pairs
  merged for color-blind readers: types and sky properties (ΔE 2.6), and sand numbers sitting between
  coral and gold.

## Files
- `plugins/cretaceous-theme/themes/cretaceous.json`, `terminal/cretaceous.json`: the theme, edited by hand.
- `docs/cretaceous-theme/marketing/render.mjs`: the store images.
