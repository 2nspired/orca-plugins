# Kurzgesagt for Orca

![Kurzgesagt for Orca](images/cover.png)

A bright night-sky theme for [Orca](https://github.com/stablyai/orca): deep indigo surfaces,
a gold highlight, and vivid teal, pink, lime and peach code colors. It includes an app theme,
syntax colors and a matching terminal theme.

Every text color is checked against its background, including code inside diffs, so it stays
bright without getting hard to read.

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
   `https://github.com/2nspired/orca-plugins`.
2. Install **Kurzgesagt for Orca** from that catalog.
3. In **Settings → Appearance**, pick **Kurzgesagt** as the app theme.
4. In the terminal settings, pick **Kurzgesagt** as the terminal theme.

If you installed an earlier copy from a local folder, uninstall it first so only one
"Kurzgesagt" theme is listed.

## Colors

| Role | Color |
|---|---|
| Editor background | `#24166e` |
| Sidebar and tab bar | `#1b0f5a` |
| Highlight (focus, active tab, buttons) | `#fca503` |
| Text / muted text | `#f3eeff` / `#b3b0ec` |
| Keywords | `#ff4f8b` |
| Strings | `#9ef25a` |
| Functions and links | `#3ee0d0` |
| Numbers and constants | `#ffc09a` |
| Types and classes | `#f08a30` |
| Comments | `#aaa6e6` |

## Customize

1. Edit a hex value in `themes/kurzgesagt.json` (app and code colors) or
   `terminal/kurzgesagt.json` (terminal colors).
2. From the repo root, run `node scripts/verify-theme.mjs plugins/kurzgesagt-theme`.
   It catches misspelled color names (Orca ignores them silently), colors Orca would swap out
   while drawing, and text that drops below 4.5:1 contrast.
3. To see your edits, add this folder under **Settings → Plugins → Development folders**
   (Orca reads it live). Installing from a local path copies a snapshot that won't change.

## Credits

Fan-made and inspired by Kurzgesagt's color palette. Not affiliated with or endorsed by
Kurzgesagt. The artwork in the screenshots is original.

## License

[MIT](LICENSE)
