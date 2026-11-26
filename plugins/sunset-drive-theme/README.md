# Sunset Drive for Orca

![Sunset Drive for Orca](images/cover.png)

A synthwave sunset theme for [Orca](https://github.com/stablyai/orca): navy night surfaces,
a sun-gold highlight, and hot pink, sky blue, sun yellow, orange and violet code colors. It
includes an app theme, syntax colors and a matching terminal theme.

Every text color is checked against its background, including code inside diffs and line
numbers in the diff gutter, so it stays vivid without getting hard to read.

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
| Text / muted text | `#fdf2ff` / `#c2b5ec` |
| Keywords | `#ff5cb8` |
| Strings | `#ffe46b` |
| Functions and links | `#63c5ff` |
| Numbers and constants | `#ffa047` |
| Types and classes | `#a97cff` |
| Properties | `#8ff0c8` |
| Comments | `#d59ab8` |

## Customize

1. Edit a hex value in `themes/sunset-drive.json` (app and code colors) or
   `terminal/sunset-drive.json` (terminal colors).
2. From the repo root, run `node scripts/verify-theme.mjs plugins/sunset-drive-theme`.
3. To see your edits, add this folder under **Settings → Plugins → Development folders**
   (Orca reads it live). Installing from a local path copies a snapshot that won't change.

## License

[MIT](LICENSE)
