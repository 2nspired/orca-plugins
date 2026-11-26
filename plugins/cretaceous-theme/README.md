# Cretaceous for Orca

![Cretaceous for Orca](images/cover.png)

A prehistoric dusk theme for [Orca](https://github.com/stablyai/orca): deep plum surfaces, a
teal highlight, and coral, gold, sand, sky and lavender code colors. Red stays reserved for errors
and removed lines. It includes an app theme, syntax colors and a matching terminal theme.

Every text color is checked against its background, including code inside diffs and line
numbers in the diff gutter, so it stays warm and vivid without getting hard to read.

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
| Text / muted text | `#fbefe4` / `#d9b3c6` |
| Keywords | `#ff6f78` |
| Strings | `#ffcf6b` |
| Functions and links | `#4fd8c8` |
| Numbers and constants | `#ff9a3c` |
| Types and classes | `#b98aff` |
| Comments | `#c9b39f` |

## Customize

1. Edit a hex value in `themes/cretaceous.json` (app and code colors) or
   `terminal/cretaceous.json` (terminal colors).
2. From the repo root, run `node scripts/verify-theme.mjs plugins/cretaceous-theme`.
3. To see your edits, add this folder under **Settings → Plugins → Development folders**
   (Orca reads it live). Installing from a local path copies a snapshot that won't change.

## License

[MIT](LICENSE)
