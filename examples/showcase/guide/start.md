# Getting started

Build a small handbook with a home page, a setup guide and local search. If you already have a site, start with the [migration guide](./migration.md).

## Install the archive

Use Node.js 22.18 or newer. Save the [compiled package](https://github.com/RemakeLive/vizepress/releases/download/v0.1.0-alpha.0/remakelive-vizepress-0.1.0-alpha.0.tar.gz) and its [checksum](https://github.com/RemakeLive/vizepress/releases/download/v0.1.0-alpha.0/remakelive-vizepress-0.1.0-alpha.0.tar.gz.sha256) in an empty project directory. Keep the archive compressed. From that directory, verify the download and install it as a local file.

```sh
sha256sum -c remakelive-vizepress-0.1.0-alpha.0.tar.gz.sha256
npm init -y
npm pkg set type=module
npm install vue@3.5.47
npm install --save-dev ./remakelive-vizepress-0.1.0-alpha.0.tar.gz
```

On macOS, use `shasum -a 256 -c` for the checksum. On Windows, compare the output of `Get-FileHash -Algorithm SHA256` on the archive with the digest in the checksum file. Keep the archive available at the same path for subsequent installations.

::: tip Prefer a generated project?
Run `npx --no-install vizepress init docs`, accept the default source directory and choose the default theme. Then skip to [Start the server](#start-the-server). The remaining tutorial creates the files by hand.
:::

## Create a page

Save the following Markdown as `docs/index.md`.

```md
# My handbook

Welcome to the team. [Set up your workspace](./guide/setup.md#install).
```

Create `docs/guide/setup.md` with a stable link target.

```md
# Set up your workspace

## Installation {#install}

Open a terminal and check that Node.js is installed.
```

Add `docs/.vizepress/config.ts` to set the title and enable search.

```ts{4,6}
import { defineConfig } from '@remakelive/vizepress'

export default defineConfig({
  title: 'Handbook',
  themeConfig: {
    search: { provider: 'local' },
    sidebar: [
      { text: 'Home', link: '/' },
      { text: 'Setup', link: '/guide/setup' }
    ]
  }
})
```

## Start the server

```sh
npx --no-install vizepress dev docs
```

Open the URL printed by Vite. Edit a heading and save the file. The browser should update automatically. With the handwritten example, press Ctrl+K or Command+K, search for **installation** and press Enter. The result should take you to the matching heading.

## Check the output

Stop the development server with Ctrl+C. Build the static site, then serve it locally.

```sh
npx --no-install vizepress build docs
npx --no-install vizepress preview docs
```

Check `docs/.vizepress/dist/` and reload a nested URL in the preview. For a site mounted under a subpath, set the same [base path](./configuration.md#base-paths) in development and production.

Next, try [writing Markdown](./markdown.md) or [embedding a Vue component](./vue.md).
