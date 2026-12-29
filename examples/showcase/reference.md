# CLI and API

Use the CLI for local work and the typed Node API when you need to script a build. Both read the configuration under `docs/.vizepress/` (or another supported config directory).

## Commands

Run the commands in npm scripts, or prefix them with `npx --no-install` after installing the archive. For example, `npx --no-install vizepress build docs` reads the configuration under `docs/.vizepress/`.

| Command | Purpose |
| --- | --- |
| `vizepress init docs` | Create a project from a template. |
| `vizepress dev docs` | Start Vite for the docs root. |
| `vizepress build docs` | Render pages and browser assets. |
| `vizepress preview docs` | Serve the output locally. |

Use `--port 5174` to choose a development or preview port. Use the same `--base /manual/` for development, build and preview if your site lives under a nested path.

## Typed API

```ts
import { buildSite, type Options } from '@remakelive/vizepress'

const options = { root: 'docs', base: '/manual/' } satisfies Options
const { dist, pages } = await buildSite(options)
```

The `pages` value counts source pages. The `dist` value is the resolved output path. Use `devSite` or `previewSite` for a local server and await its `close()` method when your checks finish. The package root is the Node API. Import browser helpers and components in themes or Markdown from `@remakelive/vizepress/client`.

## Optional packages

The default installation includes Shiki and MiniSearch. Install optional dependencies in the project that enables them.

| Feature | Development dependencies |
| --- | --- |
| `markdown.math: true` | `markdown-it-mathjax3@^4.3.2` |
| `themeConfig.search.provider: 'algolia'` | `@docsearch/js@^4.7.1`, `@docsearch/css@^4.7.1` and `@docsearch/sidepanel-js@^4.7.1` |

## Content exports

Enable `markdownExports: true` to write `llms.md`, `search.json` and files under `markdown/`. Only enable this for reviewed public sources. Set `search: false` on pages to omit from the generated index and downloads.

Excluding a page from search still leaves its HTML accessible. Keep internal drafts and private assets outside public source directories, or explicitly exclude draft pages using `srcExclude`. Review included files, Vue source and links in the generated downloads.

## Next steps

New to VizePress? Start with [Getting started](./guide/start.md), then add a [live Vue component](./guide/vue.md). If you already have a VitePress site, follow the [migration guide](./guide/migration.md).
