# Folio for Orca

![Folio for Orca](images/cover.png)

Paper themes for [Orca](https://github.com/stablyai/orca), soft on the eyes during the day and
in the evening. **Folio Light** is ink on an ivory page. **Folio Dark** is a page under a
reading lamp. Code is in ink tones, and selections look like a yellow highlighter.

![Folio Light](images/light.png)

![Folio Dark](images/dark.png)

<details>
<summary>More screenshots</summary>

![Diffs in both variants](images/diff.png)

![Every Folio ink](images/palette.png)

</details>

## Install

Requires Orca 1.4.246 or newer.

1. In Orca, open **Settings → Plugins → Add catalog** and enter
   `https://github.com/2nspired/orca-plugins` (skip this if you already added it).
2. Install **Folio for Orca** from that catalog.
3. In **Settings → Appearance**, pick **Folio Light** for light mode and **Folio Dark** for dark
   mode, and let Orca follow the system appearance.
4. In the terminal settings, pick the **Folio Light** and **Folio Dark** terminal themes the same way.

## Colors

| Code | Folio Light | Folio Dark |
|---|---|---|
| Keywords, bold | oxblood `#8e2a49` | dusty rose `#fca7bb` |
| Strings | indigo `#3558ab` | soft blue `#8ecfe0` |
| Functions | viridian `#1b6a5b` | sage `#b2cf96` |
| Types | plum `#70437a` | lilac `#cbadfe` |
| Numbers and constants | sepia `#8c5518` | amber `#e2bf64` |
| Errors, underlined | vermilion `#b8321c` | coral `#ffad91` |
| Comments, italic | graphite `#6e6556` | faded pencil `#c4b59c` |
| Variables and properties | ink `#3e372f` | cream `#eadec5` |
| Selections and search matches | yellow highlighter | amber highlighter |
| Highlight (focus, active tab, buttons) | indigo `#2f5a8a` | lamp amber `#e2b45f` |

## Accessibility

Folio's contrast is softer than a high-contrast theme, but it never drops below these rules:

- Body text sits between APCA Lc 75 and 92: Lc 87 in Folio Light, Lc 84 in Folio Dark. APCA is
  the WCAG 3 candidate, and Lc 75 is its minimum for body text.
- Code colors, comments and punctuation are at least Lc 60.
- Every text color meets WCAG 2 (4.5:1) on every surface it appears on, including selections,
  diff rows and line numbers in the diff gutter.
- Simulated protanopia, deuteranopia and tritanopia keep every pair of code colors apart
  (ΔE2000 8 or more). Added and removed lines stay further apart (10 or more). Added lines are
  blue and removed lines are rust, a pair that red-green color blindness doesn't merge.
- Focus rings and the active-tab indicator are at least 3:1.
- Diffs keep their `+` and `−` markers, so changes never rely on color alone.

## Customize

The palette lives in `docs/folio-theme/build.mjs` (in this repo). Edit a color, then from the repo root:

```sh
node docs/folio-theme/build.mjs                       # writes both variants and checks the contrast targets
node scripts/verify-theme.mjs plugins/folio-theme     # Orca rules, WCAG, color blindness
node docs/folio-theme/marketing/render.mjs            # store images
```

## License

[MIT](LICENSE)
