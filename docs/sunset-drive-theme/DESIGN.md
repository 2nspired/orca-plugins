# Sunset Drive theme for Orca — design (2026-11-26)

## Why
A second theme in the mood of two synthwave sunset wallpapers (a coastal road at
dusk: navy night sky, a magenta and violet band, a yellow-to-orange sun). The wallpapers were only
a color reference and are not shipped. Same goals as Kurzgesagt: exciting and bright enough to see
clearly, still easy on the eyes.

## Goals / non-goals
- Goal: one dark theme for app, syntax and terminal, published in the same catalog.
- Goal: navy surfaces, sun-gold highlight, hot pink / sky blue / sun yellow / orange / violet code.
- Goal: every text color passes `scripts/verify-theme.mjs` (Orca's paint rules, 4.5:1 text,
  readable diffs and diff gutters).
- Non-goal: shipping or tracing the reference wallpapers (AI-generated, watermarked, car badges).
- Anti-goal: neon text on neon fills; muddy purple-on-navy text.

## Approach
Same structure as `plugins/kurzgesagt-theme` (hand-written JSON plus the shared checker), chosen
because it is proven and every color stays easy to find. Store images come from an original
sunset-road scene drawn in the theme's colors.

## Palette (sampled from the references, then adjusted for contrast)
| Role | Hex | From the reference |
|---|---|---|
| Editor background | `#1c1f63` | night sky `#161962`, lifted slightly |
| Sidebar, tab bar | `#141753` | upper sky `#0b104a` |
| Cards, popovers, active tab | `#262a78` | ocean `#112190`, toned down |
| Hover / selection surface | `#34318f` | ocean toward violet |
| Borders | `#3a3a9a` | |
| Main text | `#fdf2ff` | warm white |
| Muted text | `#c2b5ec` | road lines, lilac |
| Highlight (focus, active tab, buttons) | `#ffa526` | sun, orange-gold |
| Keywords | `#ff5cb8` | sun halo, hot pink |
| Strings | `#ffe46b` | sun core, yellow |
| Functions and links | `#63c5ff` | ocean, sky blue |
| Numbers and constants | `#ffa047` | low sun, orange |
| Types and classes | `#c792ff` | sky band, violet |
| Properties | `#b8c4ff` | periwinkle |
| Comments | `#d59ab8` italic | lit building edges, dusty rose |
| Added / removed | `#6ff0b0` / `#ff4d5e` | mint (no green in the scene) / tail lights |

Diff rows, changed-word boxes and gutters are dark, nearly solid green and red, picked by search
so every syntax color stays at 4.5:1 on rows and line numbers stay at 4.5:1 on gutters.

## Accessibility pass (2026-11-26)
Checked with the color-blindness simulation added to `scripts/verify-theme.mjs`. Diff rows,
changed-word boxes and gutters are now shared by all themes: added `#002929d9` / `#155056d9` /
`#00545cd9` (deep teal), removed `#471800d9` / `#733926d9` / `#853700d9` (rust). Dark green vs dark
red scored ΔE 5 for deuteranopia; teal vs rust scores 17 on rows and 30 on gutters, while every code
color stays at 4.5:1 on the rows. Code colors changed only where a pair merged: types `#c792ff` → `#a97cff` (deeper violet) and properties `#b8c4ff` → `#8ff0c8` (mint), because sky functions merged with both (ΔE 1.9 and 3.3).
