# Getting started

Create a local documentation site with a home page, a guide and a searchable sidebar.

## Install the archive

Build the archive in the generator repository with `npm pack --offline`. In a separate test project with Vue and the dependencies cached, install that archive.

```sh
npm install --offline --save-dev /path/to/tiktools-vize-docs-0.1.0-alpha.0.tgz
```

## Create a page

Save the following Markdown as `docs/index.md`.

```md
# My handbook

Welcome to the team.
```

Create `docs/.vitepress/config.ts` alongside the page.

```ts{4,6}
import { defineConfig } from '@tiktools/vize-docs'

export default defineConfig({
  title: 'Handbook',
  themeConfig: {
    search: { provider: 'local' }
  }
})
```

## Start the server

```sh
npx --no-install vizedocs dev docs
```

Open the URL printed by Vite. Edit the heading and save the file. The browser should update automatically.

::: tip
Press **Ctrl K** or **⌘ K** to search this site. Try searching for “slots”.
:::

## Check the output

```sh
npx --no-install vizedocs build docs
npx --no-install vizedocs preview docs
```

Open the preview, then reload a nested URL. Test your actual deployment base before sharing the build.
