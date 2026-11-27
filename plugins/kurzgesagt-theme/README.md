# Kurzgesagt for Orca

![Kurzgesagt for Orca](images/cover.png)

A bright night-sky dark theme for [Orca](https://github.com/stablyai/orca): deep indigo
surfaces, a gold highlight, and vivid pink, lime, teal, peach and orange code. It includes an app
theme, syntax colors and a matching terminal theme.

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
2. Install **Kurzgesagt for Orca** from that catalog.
3. In **Settings → Appearance**, pick **Kurzgesagt** as the app theme.
4. In the terminal settings, pick **Kurzgesagt** as the terminal theme.

## Colors

| Role | Color |
|---|---|
| Editor background | `#24166e` |
| Sidebar and tab bar | `#1b0f5a` |
| Highlight (focus, active tab, buttons) | `#fca503` |
| Body text / muted text | `#f3eeff` / `#b3b0ec` |
| Keywords | `#ff4f8b` |
| Strings | `#9ef25a` |
| Functions and links | `#3ee0d0` |
| Numbers and constants | `#ffc09a` |
| Types and classes | `#f08a30` |
| Properties | `#b9a6ff` |
| Comments | `#aaa6e6` |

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

1. Edit a hex value in `themes/kurzgesagt.json` (app and code colors) or `terminal/kurzgesagt.json`
   (terminal colors).
2. From the repo root, run `node scripts/verify-theme.mjs plugins/kurzgesagt-theme`. It catches misspelled
   token names (Orca ignores them silently), colors Orca would swap out while drawing, and text
   below 4.5:1.
3. Re-render the store images with `node docs/kurzgesagt-theme/marketing/render.mjs` (needs Google Chrome).
4. To see your edits live, add this folder under **Settings → Plugins → Development folders**.
   Installing from a local path copies a snapshot that won't change.

## Credits

Fan-made and inspired by Kurzgesagt's color palette. Not affiliated with or endorsed by
Kurzgesagt. The artwork in the store images is original.

## License

[MIT](LICENSE)
