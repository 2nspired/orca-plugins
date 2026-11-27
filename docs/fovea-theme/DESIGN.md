# Fovea theme for Orca: design

## Concept
A theme built from research rather than from a picture: colors and contrast
chosen to be easy on the eyes over long sessions, in a light and a dark version, plain and simple
but fully usable for everything Orca shows. The unique angle: every color decision traces to a
published finding, and the README cites it.

**Name:** *Fovea*, after the center of the retina that does all fine reading, and whose
blind spot for blue shapes one of the rules below. Variants: **Fovea Light** and **Fovea Dark**.

## Goals and non-goals
- Goal: two variants (light for lit rooms, dark for dim rooms) that share hues, so switching
  between them feels like one theme.
- Goal: few colors with clear meaning (about 5 code categories), plain text for the rest.
- Goal: everything else in Orca stays fully themed (all 75 app tokens, diffs, git, terminal).
- Non-goal: decorative or illustrated look; maximum vividness.
- Anti-goal: pure black or white, red for frequent code, saturated dark blue for small text,
  rainbow highlighting.

## Evidence
| Finding | Strength | Rule |
|---|---|---|
| Luminance contrast drives legibility and fatigue; color contrast can't replace it (Xie et al. 2021) | good | Every text color has an explicit brightness-contrast target |
| Dark text on light reads better in lit rooms, via pupil constriction (Piepenbrock, Mayr & Buchner 2014) | good | Light variant is the daytime default |
| Dark mode tires less in dim rooms (IJHCI 2024; tablet study 2025) | moderate | Dark variant for dim rooms; README recommends Orca's automatic light/dark switching |
| ~4500 K white is least fatiguing; very warm 2800 K is most (IJHCI 2024) | moderate | Neutrals are near-neutral with a slight warm tint, never cream or sepia |
| Red text is most fatiguing in dark mode, yellow least (Sensors 2024) | moderate | Red only for errors and removed lines; amber is the most frequent accent |
| The central fovea has no S-cones (foveal tritanopia) | strong anatomy, applied by inference | No saturated dark blue for small text; blue hues only at high lightness |
| Syntax coloring helps modestly, mostly novices; B&W code is workable (Sarkar 2015; Beelders & du Plessis 2015) | moderate | ~5 colored categories; style (bold, italic, dimming) for the rest |
| ~5–7 colors are reliably told apart at a glance (cited in Healey 1996) | guidance | At most 5 code accent hues |
| APCA: Lc 75 minimum body text, Lc 90 preferred, Lc 60 secondary (WCAG 3 candidate) | method guidance | Body text ≈ Lc 90; code accents ≥ Lc 75; comments and muted text ≥ Lc 60 |
| Pure white on black causes halation with astigmatism | plausible, mostly anecdotal | Off-black and off-white only (free to follow) |
| OKLCH is perceptually uniform (Ottosson 2020, CSS Color 4) | established | All colors defined in OKLCH; accents share one lightness per variant |
| Light green background lowered fatigue markers (Li et al. 2025) | weak (n=40, L1 only) | At most a barely-there green-yellow lean in the light background; not a pillar |

## Approach
1. **Few meaningful colors (chosen).** ~5 colored categories, the rest plain with style.
   Best fit for the evidence and for "plain but functional".
2. Nearly monochrome (lightness and style only). Calmest, but gives up color's scanning benefit.
3. Full six categories, scientifically tuned. Familiar, but against the evidence and close to the
   other themes.

## Palette
**Code (Orca's editor token set, checked in Orca 1.4.277's Monaco mapping):**
| Category | Fovea Light | Fovea Dark |
|---|---|---|
| Strings | blue `#046790` | blue `#90d6fe` |
| Numbers and constants | amber `#674c02` | amber `#fed376` |
| Control flow (`if`, `return`, `throw`, loops; Monaco `keyword.flow`), bold | plum `#9d3d71` | pink `#febad9` |
| Comments, italic | `#66645d` | `#b9b7ae` |
| Errors, underlined (red is used nowhere else) | `#b81a25` | `#ff978f` |
| Other keywords, bold | body text | body text |
| Variables, properties, types, function calls | body text `#3e3c35` | body text `#e8e6dd` |
| Punctuation, operators | muted | muted |
| Markdown headings and links / code spans | control-flow color / amber | control-flow color / amber |

Backgrounds: `#f8f6ee` (light) and `#1b1914` (dark). The UI highlight (focus, active tab, buttons) is teal: `#067272` (light) and `#65d2d2` (dark).

**Color construction:**
- A small generator (`docs/fovea-theme/build.mjs`) holds the palette as OKLCH values and the
  targets, converts to hex, and writes both variants' theme and terminal JSON. Hand-edits go in the
  generator, not the JSON, so the science stays reproducible.
- Neutrals: light background around OKLCH L 0.97 / very low chroma / slightly warm; dark background
  around L 0.21 (not black); body text chosen to land near Lc 90 (light) and as close to it as
  off-white allows (dark).
- Accents: moderate chroma per variant, at two lightness levels (see History) (lower than the other themes,
  to avoid vibration), hues picked by search: excluding red (kept for errors) and the saturated
  blue band, maximizing the worst-case color difference in normal vision plus the three
  color-blindness simulations. Same hues in both variants.
- UI: surfaces are small lightness steps of the neutral; the highlight (focus, active tab, buttons)
  uses one accent hue at UI strength, ≥ 3:1.
- Diffs: the teal / rust scheme, re-searched for light rows in Fovea Light and dark rows in Fovea
  Dark, under the same color-blindness and contrast checks.
- Terminal: 16 ANSI colors in OKLCH, equal lightness within normal and within bright, per variant.

**Packaging:** one plugin, `plugins/fovea-theme`, contributing two app themes (`base: light`,
`base: dark`) and two terminal themes. Orca has separate light and dark theme settings, so users
can pick Fovea Light and Fovea Dark and let Orca switch with the system.

**Checker:** `scripts/verify-theme.mjs` checks both themes when a plugin contributes more than one,
and prints an APCA report for every theme. Fovea's generator enforces the stricter APCA targets
(accents Lc 75 or more, body text near Lc 90).

## Accessibility
Every text color meets WCAG 2 (4.5:1) and its APCA target on every surface it appears on. The
worst pair of colors across normal vision and three color-blindness simulations is ΔE2000 7.4
apart; added, removed and git colors are 13 or more apart.

## History
0.1: build notes on where the evidence changed the plan.

Running the generator against every target showed four things the design had to absorb:

1. **Three code accents, not four.** At the required contrast, four accents plus error red, body
   text and comments could not stay apart for color-blind readers (best case ΔE 5.3). Types are now
   plain body text; strings, numbers and control flow keep color.
2. **Two lightness levels instead of one.** At equal lightness red, orange, yellow and green collapse
   for red-green color blindness, and fine detail is resolved by lightness more than hue (Mullen 1985).
   The search places each accent at Lc 75 or 86 (numbers sit at 82 after solving), preferring the base
   level. Worst pair across normal vision and three simulations: ΔE 7.4, the measured ceiling.
3. **Links share the control-flow color.** A separate link color crowded the palette. The teal is kept
   for the UI highlight only (focus ring, active tab, buttons).
4. **Errors at Lc 60 in dark mode.** Lc 75 on a dark background forces red into pale pink that reads
   as grey to color-blind eyes. Errors are rare, short and underlined.

Also: APCA and WCAG 2 disagree in opposite directions (APCA allows lighter greys for dark-on-light),
so every color meets both. In the light variant that lifts comments to about Lc 74 and muted text to
WCAG 7:1, which line numbers need on the diff gutters. Added/removed/modified colors come from their
own search (ΔE ≥ 13 for color-blind readers).

## Files
- `docs/fovea-theme/build.mjs`: the generator. Edit targets here, not the JSON.
- `docs/fovea-theme/marketing/render.mjs`: the store images.
- `plugins/fovea-theme/`: what Orca installs.
