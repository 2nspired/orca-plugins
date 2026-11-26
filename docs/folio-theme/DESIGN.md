# Folio theme for Orca: design (2026-11-26)

## Why
A paper theme in a light and a dark version, soft on the eyes during the day and in the evening.
Fovea, the research theme, is utilitarian. Folio keeps a set of contrast rules but is meant to
look good first: colors are picked by eye and then held to the rules, rather than produced by an
optimizer.

**Name:** *Folio*, a sheet of a book. Variants: **Folio Light** (an ivory page) and **Folio Dark**
(a page under a reading lamp).

## Goals, non-goals, anti-goals
- Goal: feel like ink on paper. Warm surfaces, ink-toned code, and a yellow highlighter for
  selections and search matches.
- Goal: softer contrast than Fovea, but every text color still meets WCAG 2 (4.5:1).
- Goal: both variants map the same code categories to the same ink, so switching feels like one theme.
- Non-goal: maximum contrast or maximum vividness.
- Anti-goal: neon colors, pure black or white, or a dark variant so dark it reads as black.

## Approaches considered
1. **Hand-picked palette, checked by rules (chosen).** The colors carry the look. A build script
   enforces the contrast targets, and `scripts/verify-theme.mjs` enforces WCAG, Orca's paint rules
   and color-blindness separation. When a color fails, it is nudged rather than replaced.
2. Generated palette, as in Fovea. Very consistent, but the result looks engineered rather than
   designed, which is the opposite of this theme's aim.
3. A monochrome sepia page. Very calm, but it loses color's help for scanning code.

The dark variant uses a **lamp-lit page** (a warm, medium-dark brown with cream text), not a
charcoal sketchbook. That makes it the most distinct from Fovea Dark and keeps it from reading as black.

## Contrast rules
| Rule | Target | Enforced by |
|---|---|---|
| Body text | APCA Lc 75–92 (soft: below Fovea's 90 in dark mode, never maximum glare) | `build.mjs` |
| Code colors, comments, punctuation | APCA Lc 60 or more | `build.mjs` |
| Every text color on every surface | WCAG 2 4.5:1, including selections, diff rows and line numbers on diff gutters | `verify-theme.mjs` |
| Code categories under color blindness | ΔE2000 8 or more between each pair, under protanopia, deuteranopia and tritanopia | `verify-theme.mjs` |
| Added vs removed, git and terminal red/green | ΔE2000 10 or more | `verify-theme.mjs` |

Measured: Folio Light body text Lc 87, code Lc 69–77. Folio Dark body text Lc 84, code Lc 60–70.

## Palette
| Role | Folio Light | Folio Dark |
|---|---|---|
| Page (editor) | ivory `#f4eedf` | lamp-lit brown `#2c241c` |
| Body text | iron-gall ink `#3e372f` | cream `#eadec5` |
| Keywords (all, bold) | oxblood `#8e2a49` | dusty rose `#fca7bb` |
| Strings | indigo `#3558ab` | soft blue `#8ecfe0` |
| Functions | viridian `#1b6a5b` | sage `#b2cf96` |
| Types | plum `#70437a` | lilac `#cbadfe` |
| Numbers and constants | sepia `#8c5518` | amber `#e2bf64` |
| Comments (italic) | graphite `#6e6556` | faded pencil `#c4b59c` |
| Errors (underlined) | vermilion `#b8321c` | coral `#ffad91` |
| Properties, variables | body text | body text |
| Selection, search matches | yellow highlighter `#f2cf3a` at 40% | amber highlighter `#d9a441` at 28% |
| UI accent (buttons, focus, active tab) | indigo `#2f5a8a` | lamp amber `#e2b45f` |
| Diff added / removed | blue rows / rust rows | deep blue rows / deep rust rows |

## Build notes: where the rules changed the plan
- The first hand-picked inks failed the color-blindness checks. Strings vs types (blue vs purple)
  and keywords vs functions (red vs green) merged under red-green color blindness. A small search
  kept each ink's hue family and moved only its lightness and saturation, staying as close to
  the hand-picked color as possible. That is why the light indigo became a brighter royal blue
  and the viridian leans teal.
- In dark mode the pastels sit in a narrow lightness band between Lc 60 and the body text, so
  separation there comes mostly from hue. Soft blue moved toward cyan and lilac toward violet to
  stay apart.
- Added lines use blue rather than green, so they stay distinct from rust removed lines for red-green
  color blindness. Git "modified" uses plum (light) or lilac (dark), because sepia and amber
  were too close to the removed color.
- The light page is warmer than the roughly 4500 K white that Fovea's sources found least
  fatiguing. That is a deliberate trade for the paper look, kept well short of the very warm
  2800 K that fatigued most.

## Files
- `docs/folio-theme/build.mjs`: the palette and the APCA targets. It writes both themes and terminals.
- `docs/folio-theme/marketing/render.mjs`: the store images (cover, light, dark, diff, palette).
- `plugins/folio-theme/`: what Orca installs.
