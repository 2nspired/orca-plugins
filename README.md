# Orca plugins

Themes and plugins for [Orca](https://github.com/stablyai/orca), each in its own folder so you
can install only the ones you want.

[![Kurzgesagt for Orca](plugins/kurzgesagt-theme/images/cover.png)](plugins/kurzgesagt-theme)

## Plugins

| Plugin | What it is | Version |
|---|---|---|
| [Kurzgesagt for Orca](plugins/kurzgesagt-theme) | A bright night-sky app, syntax and terminal theme | 0.4.0 |
| [Sunset Drive for Orca](plugins/sunset-drive-theme) | A synthwave sunset app, syntax and terminal theme | 0.2.0 |
| [Cretaceous for Orca](plugins/cretaceous-theme) | A prehistoric dusk app, syntax and terminal theme | 0.3.0 |
| [Fovea for Orca](plugins/fovea-theme) | Research-based light and dark themes: APCA contrast, few colors, color-blind checked | 0.1.0 |
| [Folio for Orca](plugins/folio-theme) | Paper light and dark themes: ivory and lamp-lit pages, ink-toned code, soft measured contrast | 0.1.0 |

[![Sunset Drive for Orca](plugins/sunset-drive-theme/images/cover.png)](plugins/sunset-drive-theme)

[![Cretaceous for Orca](plugins/cretaceous-theme/images/cover.png)](plugins/cretaceous-theme)

[![Fovea for Orca](plugins/fovea-theme/images/cover.png)](plugins/fovea-theme)

[![Folio for Orca](plugins/folio-theme/images/cover.png)](plugins/folio-theme)

## Accessibility

Every theme is checked by `scripts/verify-theme.mjs` against:

- **WCAG 2.2 text contrast (AA):** all text and code colors are at least 4.5:1 on every surface
  they appear on, including selections, diff rows and changed-word highlights.
- **WCAG 2.2 non-text contrast:** focus rings and the active-tab indicator are at least 3:1.
- **APCA (informational):** the checker reports each theme's perceptual contrast (the WCAG 3
  candidate). Fovea is built to APCA targets: body text Lc 90, code colors Lc 75 or more. Folio
  uses softer ones: body text Lc 75–92, code colors Lc 60 or more.
- **Color blindness:** protanopia, deuteranopia and tritanopia are simulated (Machado et al.
  2009). Added vs removed lines, git and terminal red/green stay clearly different (ΔE2000 >= 10),
  and the six main code colors stay apart from each other (ΔE2000 >= 8). Diffs use teal or blue for
  added and rust for removed, which stays distinct for red-green color blindness.
- **Not color alone:** diffs keep their `+` / `−` markers and files their `M` / `U` letters.

## Install

This repo is an Orca plugin catalog, so you add it once and install from it inside Orca:

1. In Orca, open **Settings → Plugins → Add catalog** and enter
   `https://github.com/2nspired/orca-plugins`.
2. Find the plugin in the catalog and install it.
3. Pick the theme in **Settings → Appearance** (and in the terminal settings for terminal colors).

New versions arrive as updates in **Settings → Plugins**.

Each plugin's README has its own details.

## Repo layout

```
plugins/<name>/      what Orca installs: manifest, theme files, store images
docs/<name>/         design notes, plans and image generators (not shipped)
scripts/             tools shared by all plugins
```

## For contributors

Check a theme before committing:

```sh
node scripts/verify-theme.mjs plugins/<name>
```

It checks the manifest, theme token names, color formats and contrast, including the pairs Orca
re-checks while drawing and code colors inside diffs, plus the store's image limits. It needs
only Node 22, with no packages to install.

After changing a theme's colors, re-render its store images, for example
`node docs/kurzgesagt-theme/marketing/render.mjs` (needs Google Chrome).

To try local edits in Orca, add the plugin folder under **Settings → Plugins → Development
folders**. Installing from a local path instead copies a snapshot, which won't change when you
edit the files.

### Releasing a new version

1. Bump `version` in the plugin's `orca-plugin.json`, commit and push.
2. Add a release entry for that commit to the top of the plugin's `releases` in
   `orca-catalog.json`. Orca's validator (`pnpm validate:plugin <folder>` in an Orca checkout)
   prints the entry, including the `contentHash` Orca checks.
3. Commit the catalog on its own and push.

## License

[MIT](LICENSE)
