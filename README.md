# Orca plugins

Themes for [Orca](https://github.com/stablyai/orca). Each theme is its own plugin, so you can
install only the ones you want. Every theme includes an app theme, syntax colors and a matching
terminal theme.

## Themes

| Theme | Look | Variants | Version |
|---|---|---|---|
| [Kurzgesagt for Orca](plugins/kurzgesagt-theme) | Bright night sky: deep indigo, a gold highlight, vivid code | Dark | 0.4.0 |
| [Sunset Drive for Orca](plugins/sunset-drive-theme) | Synthwave sunset: navy night, a sun-gold highlight, pink, yellow and blue code | Dark | 0.2.0 |
| [Cretaceous for Orca](plugins/cretaceous-theme) | Prehistoric dusk: deep plum, a teal highlight, coral, gold and lavender code | Dark | 0.3.0 |
| [Fovea for Orca](plugins/fovea-theme) | Research-based: APCA-tuned contrast, few colors, each with one job | Light and dark | 0.1.0 |
| [Folio for Orca](plugins/folio-theme) | Paper: ivory and lamp-lit pages, ink-toned code, a highlighter for selections | Light and dark | 0.1.0 |

[![Kurzgesagt for Orca](plugins/kurzgesagt-theme/images/cover.png)](plugins/kurzgesagt-theme)

[![Sunset Drive for Orca](plugins/sunset-drive-theme/images/cover.png)](plugins/sunset-drive-theme)

[![Cretaceous for Orca](plugins/cretaceous-theme/images/cover.png)](plugins/cretaceous-theme)

[![Fovea for Orca](plugins/fovea-theme/images/cover.png)](plugins/fovea-theme)

[![Folio for Orca](plugins/folio-theme/images/cover.png)](plugins/folio-theme)

## Install

This repo is an Orca plugin catalog. You add it once, then install themes from it inside Orca:

1. In Orca, open **Settings → Plugins → Add catalog** and enter
   `https://github.com/2nspired/orca-plugins`.
2. Find a theme in the catalog and install it.
3. Pick the theme in **Settings → Appearance**, and its terminal theme in the terminal settings.
   For Fovea and Folio, pick the light variant for light mode and the dark variant for dark mode.

New versions arrive as updates in **Settings → Plugins**. Each theme's README has its own details.

## Accessibility

Every theme is checked by `scripts/verify-theme.mjs` against:

- **WCAG 2.2 text contrast (AA):** every text and code color is at least 4.5:1 on every surface
  it appears on, including selections, diff rows, changed-word highlights and line numbers in the
  diff gutter.
- **WCAG 2.2 non-text contrast:** focus rings and the active-tab indicator are at least 3:1.
- **Color blindness:** protanopia, deuteranopia and tritanopia are simulated (Machado et al. 2009).
  The six main code colors stay apart from each other (ΔE2000 8 or more). Added vs removed lines,
  git colors and terminal red vs green stay clearly different (ΔE2000 10 or more).
- **Not color alone:** diffs keep their `+` and `−` markers, and files keep their `M` and `U` letters.
- **APCA (informational):** the checker reports each theme's perceptual contrast (APCA is the WCAG 3
  candidate). Fovea and Folio are built to APCA targets:

  | | Body text | Code colors |
  |---|---|---|
  | Fovea | about Lc 90 | Lc 75 or more |
  | Folio | Lc 75–92 (softer) | Lc 60 or more |

  The three dark themes trade some APCA contrast for vivid color. Their code colors pass WCAG 2,
  but some sit below Lc 60.

## Repo layout

```
plugins/<name>/      what Orca installs: manifest, theme files, store images, README
docs/<name>/         design notes, image generators and (for Fovea and Folio) the palette build script; not shipped
docs/shared/fonts/   fonts used only to render store images
scripts/             tools shared by all plugins
orca-catalog.json    the catalog Orca reads
```

## For contributors

There are two kinds of theme:

- **Hand-written** (Kurzgesagt, Sunset Drive, Cretaceous): edit the JSON in `plugins/<name>/themes/`
  and `plugins/<name>/terminal/` directly.
- **Generated** (Fovea, Folio): edit `docs/<name>/build.mjs`, then run it to write the JSON.
  Don't edit the JSON by hand, because the next build overwrites it.

Check a theme before committing:

```sh
node scripts/verify-theme.mjs plugins/<name>
```

It checks the manifest, token names, color formats, contrast (including the pairs Orca re-checks
while drawing, and code colors inside diffs), color-blind separation and the store's image limits.
It needs only Node 22, with no packages to install.

After changing colors, re-render the store images with `node docs/<name>/marketing/render.mjs`
(needs Google Chrome).

To try local edits in Orca, add the plugin folder under **Settings → Plugins → Development
folders**. Installing from a local path instead copies a snapshot, which won't change when you
edit the files.

### Releasing a new version

1. Bump `version` in the plugin's `orca-plugin.json`, then commit and push.
2. Add a release entry for that commit to the top of the plugin's `releases` in
   `orca-catalog.json`. Orca's validator (`pnpm validate:plugin <folder>` in an Orca checkout)
   prints the entry, including the `contentHash` Orca checks.
3. Commit the catalog on its own and push.

## License

[MIT](LICENSE)
