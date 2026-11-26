# Cretaceous theme for Orca — design (2026-11-26)

## Why
A third theme, warm where Kurzgesagt and Sunset Drive are cool, based on a prehistoric dusk
wallpaper (crimson sky, a teal T. rex, plum shadows, a gold horizon, a mint lake). The wallpaper
was only a color reference and is not shipped.

## Decisions
- Highlight is **teal** (the chosen option): focus, active tab and buttons stay calm, and red keeps
  its usual meaning (errors, removed lines). Crimson shows up in keywords and accents.
- Backgrounds are deep plum, not red, so the theme stays easy on the eyes.
- Name "Cretaceous" (avoids film trademarks).

## Palette (sampled from the reference, adjusted for contrast)
| Role | Hex | From the reference |
|---|---|---|
| Editor background | `#34153c` | plum shadows `#2a0e22`, lifted |
| Sidebar, tab bar | `#26102d` | darker foliage |
| Cards, popovers, active tab | `#42194a` | wine clouds |
| Hover / selection surface | `#552158` | wine `#6e1234` toward violet |
| Borders | `#5e2a63` | |
| Main text | `#fbefe4` | bone (teeth) |
| Muted text | `#d9b3c6` | mauve `#624f59`, lightened |
| Highlight (focus, active tab, buttons) | `#47d6c4` | dino teal |
| Keywords | `#ff5a6e` | crimson-coral sky |
| Strings | `#ffcf6b` | gold horizon |
| Functions and links | `#4fd8c8` | teal |
| Numbers and constants | `#ffa36b` | sand `#d6a36b`, warmed |
| Types and classes | `#c98bff` | purple sky corner |
| Properties | `#ffb3d1` | tongue pink, lightened |
| Comments | `#c79bb8` italic | mauve |
| Added / removed | `#6ee7b7` / `#ff4d5e` | mint lake / crimson |

Diff rows, changed-word boxes and gutters reuse the dark green and red that already pass every
check; the checker confirms them on plum.

## 0.2.0 readability pass (2026-11-26)
Contrast already passed; the problems were relationships between colors. Too many pinks
(keywords, properties, operators, comments), purple-on-purple comments and types, and a darker
background than the other themes. Changes: background `#34153c` → `#3d1a48` (same brightness as
Kurzgesagt and Sunset Drive) with surfaces stepped up; keywords `#ff6f61` coral; properties
`#9fd4ff` sky; operators `#ffb08a` peach; comments `#c9b39f` sandstone; types `#d9b0ff` lavender;
error/deleted red `#ff6b75` to stay above 4.5:1 on the brighter plum.

## Accessibility pass (2026-11-26)
Checked with the color-blindness simulation added to `scripts/verify-theme.mjs`. Diff rows,
changed-word boxes and gutters are now shared by all themes: added `#002929d9` / `#155056d9` /
`#00545cd9` (deep teal), removed `#471800d9` / `#733926d9` / `#853700d9` (rust). Dark green vs dark
red scored ΔE 5 for deuteranopia; teal vs rust scores 17 on rows and 30 on gutters, while every code
color stays at 4.5:1 on the rows. Code colors changed only where a pair merged: types `#d9b0ff` → `#b98aff`, numbers `#ffa36b` → `#ff9a3c`, keywords `#ff6f61` → `#ff6f78`, because types merged with sky properties (ΔE 2.6) and sand numbers sat between coral and gold.
