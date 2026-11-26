# Orca plugins

Themes and plugins for [Orca](https://github.com/stablyai/orca), each in its own folder so you
can install only the ones you want.

[![Kurzgesagt for Orca](plugins/kurzgesagt-theme/images/cover.png)](plugins/kurzgesagt-theme)

## Plugins

| Plugin | What it is | Version |
|---|---|---|
| [Kurzgesagt for Orca](plugins/kurzgesagt-theme) | A bright night-sky app, syntax and terminal theme | 0.2.2 |

![Kurzgesagt theme in the editor](plugins/kurzgesagt-theme/images/editor.png)

## Install a plugin from this repo

1. Clone or download this repo.
2. In Orca, open **Settings → Plugins → Development folders** and add the plugin's folder,
   for example `<where you cloned it>/orca-plugins/plugins/kurzgesagt-theme`.
3. Pick the theme in **Settings → Appearance** (and in the terminal settings for terminal colors).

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

## License

[MIT](LICENSE)
