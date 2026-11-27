# Cretaceous for Orca

![Cretaceous for Orca](images/cover.png)

A prehistoric dusk dark theme for [Orca](https://github.com/stablyai/orca): deep plum
surfaces, a teal highlight, and coral, gold, teal, orange, lavender and sky code. Red is reserved
for errors and removed lines. It includes an app theme, syntax colors and a matching terminal theme.

![Editor with the file tree, code and terminal](images/editor.png)

![Side-by-side diff with teal added rows and rust removed rows](images/diff.png)

<details>
<summary>More screenshots</summary>

![Terminal colors](images/terminal.png)

![The palette](images/palette.png)

</details>

## Install

Requires Orca 1.4.246 or newer.

1. In Orca, open **Settings → Plugins → Add catalog** and enter
   `https://github.com/2nspired/orca-plugins` (skip this if you already added it).
2. Install **Cretaceous for Orca** from that catalog.
3. In **Settings → Appearance**, pick **Cretaceous** as the app theme.
4. In the terminal settings, pick **Cretaceous** as the terminal theme.

## Colors

| Role | Color |
|---|---|
| Editor background | `#3d1a48` |
| Sidebar and tab bar | `#2e1236` |
| Highlight (focus, active tab, buttons) | `#47d6c4` |
| Body text / muted text | `#fbefe4` / `#d9b3c6` |
| Keywords | `#ff6f78` |
| Strings | `#ffcf6b` |
| Functions and links | `#4fd8c8` |
| Numbers and constants | `#ff9a3c` |
| Types and classes | `#b98aff` |
| Properties | `#9fd4ff` |
| Comments | `#c9b39f` |
| Errors | `#ff6b75` |

## Accessibility

- Every text and code color is at least 4.5:1 (WCAG 2) on every surface it appears on, including
  selections, diff rows and line numbers in the diff gutter.
- Focus rings and the active-tab indicator are at least 3:1.
- Checked against simulated protanopia, deuteranopia and tritanopia: code colors stay apart
  (ΔE2000 8 or more), and added lines (teal) and removed lines (rust) stay clearly different.
- Diffs keep their `+` and `−` markers, so changes never rely on color alone.

This is a vivid theme. For softer, APCA-tuned contrast, see [Fovea](../fovea-theme) or
[Folio](../folio-theme).

## Customize

1. Edit a hex value in `themes/cretaceous.json` (app and code colors) or `terminal/cretaceous.json`
   (terminal colors).
2. From the repo root, run `node scripts/verify-theme.mjs plugins/cretaceous-theme`. It catches misspelled
   token names (Orca ignores them silently), colors Orca would swap out while drawing, and text
   below 4.5:1.
3. Re-render the store images with `node docs/cretaceous-theme/marketing/render.mjs` (needs Google Chrome).
4. To see your edits live, add this folder under **Settings → Plugins → Development folders**.
   Installing from a local path copies a snapshot that won't change.

## License

[MIT](LICENSE)
