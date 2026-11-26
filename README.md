# Orca plugins

Custom plugins for [Orca](https://github.com/stablyai/orca). Each folder in `plugins/` is one
self-contained plugin that Orca can load on its own.

| Plugin | What it is |
|---|---|
| [`kurzgesagt-theme`](plugins/kurzgesagt-theme) | Bright night-sky app, syntax and terminal theme |

## Layout

```
plugins/<name>/      what Orca installs: manifest, theme files, store images
docs/<name>/         design notes, plans and image generators (not shipped)
scripts/             tools shared by all plugins
```

## Try a plugin locally

Orca → **Settings → Plugins → Development folders**, then add the plugin's folder, for example
`<path-to-repo>/plugins/kurzgesagt-theme`.

## Check a theme

```sh
node scripts/verify-theme.mjs plugins/<name>
```

The script checks the manifest, theme token names, color formats, contrast (including the
pairs Orca re-checks while drawing) and store image limits. It needs only Node 22, with no
packages to install.

## Publishing

Orca's marketplace can list a plugin from a subfolder of this repo (a git URL plus `path`).
Before listing one, add a `repository` link to its manifest that points at its folder.
