# Sunset Drive for Orca

![Sunset Drive for Orca](images/cover.png)

A synthwave sunset dark theme for [Orca](https://github.com/stablyai/orca): navy night
surfaces, a sun-gold highlight, and hot pink, sun yellow, sky blue, orange, violet and mint code.
It includes an app theme, syntax colors and a matching terminal theme.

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
2. Install **Sunset Drive for Orca** from that catalog.
3. In **Settings → Appearance**, pick **Sunset Drive** as the app theme.
4. In the terminal settings, pick **Sunset Drive** as the terminal theme.

## Colors

| Role | Color |
|---|---|
| Editor background | `#1c1f63` |
| Sidebar and tab bar | `#141753` |
| Highlight (focus, active tab, buttons) | `#ffa526` |
| Body text / muted text | `#fdf2ff` / `#c2b5ec` |
| Keywords | `#ff5cb8` |
| Strings | `#ffe46b` |
| Functions and links | `#63c5ff` |
| Numbers and constants | `#ffa047` |
| Types and classes | `#a97cff` |
| Properties | `#8ff0c8` |
| Comments | `#d59ab8` |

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

1. Edit a hex value in `themes/sunset-drive.json` (app and code colors) or `terminal/sunset-drive.json`
   (terminal colors).
2. From the repo root, run `node scripts/verify-theme.mjs plugins/sunset-drive-theme`. It catches misspelled
   token names (Orca ignores them silently), colors Orca would swap out while drawing, and text
   below 4.5:1.
3. Re-render the store images with `node docs/sunset-drive-theme/marketing/render.mjs` (needs Google Chrome).
4. To see your edits live, add this folder under **Settings → Plugins → Development folders**.
   Installing from a local path copies a snapshot that won't change.

## License

[MIT](LICENSE)
