# Kurzgesagt for Orca

![Kurzgesagt for Orca](images/cover.png)

A bright night-sky theme for [Orca](https://github.com/stablyai/orca): deep indigo surfaces,
a gold highlight, and vivid teal, pink, lime and yellow code colors. It includes an app theme,
syntax colors and a matching terminal theme.

Fan-made and inspired by Kurzgesagt's color palette. Not affiliated with Kurzgesagt.

![Editor](images/editor.png)
![Diff view](images/diff.png)
![Terminal](images/terminal.png)
![Palette](images/palette.png)

## Install from this folder

1. Orca → **Settings → Plugins → Development folders**, add the full path to this folder.
2. In **Settings → Appearance**, pick **Kurzgesagt** as the app theme.
3. In the terminal settings, pick **Kurzgesagt** as the terminal theme.

## What's in here

| File | What it controls |
|---|---|
| `orca-plugin.json` | Manifest: the theme, the terminal theme and the store images |
| `themes/kurzgesagt.json` | App colors (`tokens`) and syntax colors (`tokenColors`) |
| `terminal/kurzgesagt.json` | Terminal background, cursor and the 16 ANSI colors |
| `images/` | Store cover and screenshots, generated from the theme colors |

## Tweak a color

1. Change a hex value in `themes/kurzgesagt.json` or `terminal/kurzgesagt.json`.
2. From the repo root, run `node scripts/verify-theme.mjs plugins/kurzgesagt-theme`.
   It catches misspelled token names (Orca ignores those silently), colors Orca would
   swap out at paint time, text below 4.5:1 contrast, and images outside the store's limits.
3. Run `node docs/kurzgesagt-theme/marketing/render.mjs` to re-render the images in the new colors.
4. Quit Orca with Cmd+Q and reopen it. Orca caches development plugins, so switching themes alone keeps showing the old colors.

Main colors: editor `#24166e`, sidebar `#1b0f5a`, gold highlight `#fca503`, muted text `#b3b0ec`.
Syntax: keywords `#ff4f8b`, strings `#9ef25a`, functions `#3ee0d0`, numbers `#ffc93c`, types `#ff8a3d`.
