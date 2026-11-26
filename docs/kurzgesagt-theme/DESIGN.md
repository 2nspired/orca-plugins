# Kurzgesagt theme for Orca — design (2026-11-26)

## Why
Based on the look of the "Kurzgesagt Inspired" Chrome theme, which is easy on the eyes. The goal is
an interface that is exciting and bright enough to see clearly. Fine-tuning comes later.

## Goals / non-goals
- Goal: one dark Orca theme covering app chrome, syntax highlighting and terminal.
- Goal: dark indigo surfaces (from the Chrome theme) + bright, saturated Kurzgesagt accents.
- Goal: easy to tweak later: every color is a plain hex value in a JSON file.
- Non-goal: publishing to the Orca marketplace (for now), a light variant, build scripts. A small verify script is in scope.
- Anti-goal: low contrast or muddy purple-on-purple text; neon that hurts after an hour.

## Approaches
1. **Hand-written plugin files (chosen):** simplest, every color easy to find.
2. Fork Shades of Purple's palette + build scripts: single source of truth, but heavy for a personal theme.
3. Terminal-only custom theme in settings: leaves the app and code untouched; misses the point.

## Design
Local data-only plugin in `plugins/kurzgesagt-theme/`, loaded through Orca's dev plugin path:
- `orca-plugin.json`: manifest v2, `execution: "data"`, contributes 1 theme + 1 terminal theme.
- `themes/kurzgesagt.json`: `base: "dark"`, app CSS tokens (same token set as Shades of Purple) + `tokenColors`.
- `terminal/kurzgesagt.json`: terminal palette.

### Palette
| Role | Hex | Source |
|---|---|---|
| Editor / main background | `#24166e` | between Chrome frame `#210058` and new-tab `#010042` |
| Sidebar, tab bar | `#1b0f5a` | deeper indigo |
| Cards, popovers, active tab | `#2f1a85` | brighter Chrome frame |
| Hover / selection surface | `#3d24a3` | toward Chrome toolbar `#360089` |
| Borders | `#4330a8` | |
| Main text | `#f3eeff` | near-white, slight violet |
| Muted text | `#b3b0ec` | brightened Chrome inactive tab text |
| Primary / focus / active tab indicator | `#fca503` | Chrome active tab gold |
| Secondary surface (outline buttons, key hints) | `#33208f` | between card and hover; violet `#936efa` (Chrome bookmark) kept for selection and properties |
| Links, functions | `#3ee0d0` | Kurzgesagt teal |
| Keywords | `#ff4f8b` | Kurzgesagt hot pink |
| Strings | `#9ef25a` | Kurzgesagt lime |
| Numbers / constants | `#ffc93c` | Kurzgesagt yellow |
| Types / classes | `#ff8a3d` | Kurzgesagt orange |
| Comments | `#aaa6e6` italic | soft lavender |
| Diff added / removed | markers `#7ee05a` / `#ff4f6d`; rows `#12301cd9` / `#5a071cd9`; changed words `#235233d9` / `#86273fd9` | dark, nearly solid so every code color stays at 4.5:1 inside diffs |

Terminal: background `#24166e`, foreground `#f3eeff`, cursor `#fca503`; ANSI colors use the
accents above (red `#ff4f6d`, green `#8ee05a`, yellow `#ffc93c`, blue `#6c8cff`,
magenta `#ff5fb0`, cyan `#3ee0d0`) with lighter bright variants.

## Left to the builder
- Exact secondary tokens (git decorations, worktree sidebar), following the palette above.
- Checking that main and muted text are readable on every surface (aim for WCAG AA, 4.5:1).
- How to register the folder as a dev plugin path, and confirming Orca loads it.
- 2026-11-26: v0.2 brightened surfaces and muted text; v0.1 read as too dark in use.
- 2026-11-26: v0.2.1 stronger diff tints (30% rows, 45% changed words) so added/removed read as green/red instead of grey/purple.
- 2026-11-26: v0.2.2 dark, nearly solid diff rows. The 30% tints in v0.2.1 lightened rows and pushed code colors below 4.5:1 (reported "hard to read"); verify now checks every syntax color on diff rows.
- 2026-11-26: v0.3.1 diff gutters medium green `#255635d9` / raspberry `#931f3cd9`. The solid bright gutters in 0.2.2 made line numbers unreadable (1.2:1); verify now checks line numbers on the gutter.

## Accessibility pass (2026-11-26)
Checked with the color-blindness simulation added to `scripts/verify-theme.mjs`. Diff rows,
changed-word boxes and gutters are now shared by all themes: added `#002929d9` / `#155056d9` /
`#00545cd9` (deep teal), removed `#471800d9` / `#733926d9` / `#853700d9` (rust). Dark green vs dark
red scored ΔE 5 for deuteranopia; teal vs rust scores 17 on rows and 30 on gutters, while every code
color stays at 4.5:1 on the rows. Code colors changed only where a pair merged: numbers `#ffc93c` → `#ffc09a` (peach) and types `#ff8a3d` → `#f08a30`, because lime strings and yellow numbers looked identical (ΔE 3.4).
