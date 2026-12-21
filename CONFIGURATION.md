# Configure VizePress

[Start a site](README.md#create-a-site) · [Migrate an existing project](MIGRATION.md) · [CLI](#cli) · [Typed API](#typed-api) · [Search](#local-search) · [Optional features](#optional-features)

## Choose a project root

The root argument tells the CLI where to look for configuration. It also controls how relative source, theme and output paths resolve.

| Layout | Command from the package directory | Default output |
| --- | --- | --- |
| `docs/index.md` and `docs/.vizepress/config.ts` | `vizepress build docs` | `docs/.vizepress/dist/` |
| Existing `docs/.vizedocs/config.ts` | `vizepress build docs` | `docs/.vizedocs/dist/` |
| Existing `docs/.vitepress/config.ts` | `vizepress build docs` | `docs/.vitepress/dist/` |
| Only `docs/index.md`, with no root page or root config | `vizepress build .` | `dist/vizepress/` |

**Configured projects.** Start with `docs/.vizepress/config.ts`, or use `config.mts` when the containing package lacks `"type": "module"`. Configuration can also live in `.vizepress/config/index.ts`. Existing `.vizedocs` and `.vitepress` projects keep their theme and output locations. If multiple directories contain config files, discovery prefers `.vizepress`, then `.vizedocs`, then `.vitepress`. A generated folder with no config cannot shadow a real config file.

**Simplified projects.** Pass the parent of `docs/` to use automatic navigation, local search, Markdown downloads, public assets from `public/` and global components such as `components/Counter.vue`. Component filenames must begin with a capital letter. When moving to a configured project, set these options explicitly if you need to preserve the same behavior.

Use trusted sources. Configuration, Markdown, plugins and Vue examples can execute code during a build. Keep secrets and private assets outside public directories.

## Missing pages

Serve the built `404.html` with HTTP status 404 at the requested URL. The default page includes a home link and works with JavaScript disabled. To customize the content, add `404.md` at the source root and include a link back to the home page.

For a fixed deployment path, set `base` to that path (for example `/manual/`). With `base: './'`, the same fallback can be served at different depths. Preview supplies the mount path and preserves fragment links on the requested page.

On another host, insert `<base data-vp-404-base href="/manual/">` with your mount path immediately after the opening `<head>` tag in the fallback response, before the site-root initializer and relative assets. The router removes this marked element when leaving the fallback. For fragment-only links such as `href="#details"`, prefix the fragment with the requested path and query string, escaped for an HTML attribute. This keeps links on the missing page even with JavaScript disabled. If your host cannot modify fallback responses, build with a fixed base.

## CLI

Run `npx --no-install vizepress --help` in a project where the archive is installed. The table shows the shorter form available in npm scripts.

| Command | Purpose |
| --- | --- |
| `vizepress init docs` | Generate a TypeScript config, example pages and optional theme files in a new project. |
| `vizepress dev docs` | Start Vite and update the browser as you edit. |
| `vizepress build docs` | Create static pages, client assets and selected exports. |
| `vizepress preview docs` | Serve the most recent build on loopback, normally port 4173. |
| `vizepress --version` | Print the installed renderer and Vite versions. |

The `vizedocs` and `vitepress` executable names remain available as aliases.

Use `--port 5174` to select a development or preview port. For a nested mount, use the same `--base /manual/` for all three site commands, or put `base` in the config. Configure your static host to serve extensionless paths from the matching HTML files if you enable `cleanUrls`.

When creating a new site, `init` checks generated files and script names before writing. If a script already uses your chosen name, select another prefix or skip script generation. For an existing site, follow the [migration guide](MIGRATION.md).

## Configure navigation and content

This example assumes `docs/index.md` and `docs/guide/setup.md`. Save it as `docs/.vizepress/config.ts`. Navigation links start at the site root. The renderer applies `base`.

```ts
import { defineConfig } from '@remakelive/vizepress'

export default defineConfig({
  title: 'Handbook',
  description: 'Installation and setup',
  lang: 'en',
  base: '/manual/',
  srcExclude: ['**/drafts/**', '**/_*.md'],
  themeConfig: {
    nav: [{ text: 'Setup', link: '/guide/setup' }],
    sidebar: [
      { text: 'Home', link: '/' },
      { text: 'Setup', link: '/guide/setup' }
    ],
    search: { provider: 'local' }
  }
})
```

| Option | How to use it |
| --- | --- |
| `srcDir` | Resolve Markdown from a subdirectory relative to the CLI root. The default is the root itself. |
| `srcExclude` | Exclude matching Markdown paths from the site. Check public files and includes separately. |
| `outDir` | Reserve a directory for generated files. Each successful build replaces the previous tree. Keep source files, uploads and unrelated artifacts elsewhere. |
| `cacheDir` | Select a cache directory private to the checkout. The default is `cache/` inside the active config directory. |
| `vite.publicDir` | Set the public asset directory relative to the source directory. It defaults to `public/`. |
| `locales` | Give the default language the key `root`. Use path prefixes such as `ja` for additional editions and specify their language and labels. |
| `cleanUrls` | Omit `.html` from navigation links. Verify direct requests and reloads on the intended host. |
| `router.prefetchLinks` | Use the default viewport prefetch, choose `'intent'` for hover and focus, or set `false` to disable prefetch. |

### Page metadata

Use YAML frontmatter for page-specific overrides and explicit IDs for links you need to preserve.

```md
---
title: Setup
description: Prepare a local workspace
---

# Setup

## Install the tools {#install}

Follow the setup checklist.
```

Markdown includes and code snippets can read files inside the project root, including shared files alongside a nested `srcDir`. The `@` prefix still resolves from `srcDir`. Standalone Markdown renderers use their source directory as the root. Symbolic links must resolve inside that boundary. Use absolute link targets without parent directory steps, or use relative links. After repairing a rejected import, edit the referring page or restart the development server to refresh local search. Rejected paths are never watched. Keep private files outside the project when accepting content from other authors. Disable file imports with `markdown: { include: false, snippet: false }` when they are unnecessary.

Set `search: false` in frontmatter to omit a page from local search and optional Markdown downloads. The HTML is still public. To generate source downloads in a configured project, set `markdownExports: true`. Review `llms.md`, `search.json` and each file under `markdown/` before distribution. Downloads can include Vue source and original Markdown links. See [content and export rules](specs/003-markdown-llms.md).

## Vue components and themes

Use `<script setup lang="ts">` in a Markdown page to import a component relative to that page. For example, `docs/guide/steps.md` can import `docs/components/Stepper.vue`.

```vue
<script setup lang="ts">
import Stepper from '../components/Stepper.vue'
</script>

<Stepper :initial="3" />
```

Extend the default theme in `docs/.vizepress/theme/index.ts`. Put the referenced stylesheet next to it.

```ts
import type { Theme } from '@remakelive/vizepress'
import DefaultTheme from '@remakelive/vizepress/theme'
import './style.css'

export default { extends: DefaultTheme } satisfies Theme
```

Use `@remakelive/vizepress/theme-without-fonts` when the site supplies its own fonts. In theme code or Markdown, import `useData`, `useRoute`, `useRouter` or `withBase` from `@remakelive/vizepress/client`. Use `ClientOnly` for browser-only rendering. Place browser API calls in a mounted hook so server rendering can complete. The package root provides the Node API and shared types. VitePress-compatible root aliases still work for client code compiled by VizePress; use the explicit `/client` entry for new code and TypeScript tooling.

## Local search

Set `themeConfig.search.provider` to `'local'` to index the text of eligible sections with MiniSearch. Opening search loads the active locale's index. Arrow keys move through results, Enter opens the selected section and Escape returns focus to the opener.

Set `themeConfig.search.options.detailedView` to control previews.

| Value | Result |
| --- | --- |
| `'auto'` | Start compact and allow readers to switch to detailed results. |
| `true` | Show detailed results by default. |
| `false` | Disable detailed previews and omit the corresponding preview assets. |

Detailed mode loads a locale manifest and plain text for matching documents on demand. The dialog displays short highlighted excerpts without loading the page bundle. Standard search uses the same Markdown render as the page. A custom `_render` hook can produce different search text and incurs a separate render. Test custom tokenizers and anchors in each locale.

## Optional features

### Math and Algolia

The showcase uses the repository's development dependencies. A consuming site installs only the integrations it enables.

For `markdown.math: true`, add the math renderer.

```sh
npm install -D markdown-it-mathjax3@^4.3.2
```

For `themeConfig.search.provider: 'algolia'`, supply the site's search options and install all three packages. The side panel is loaded dynamically and must resolve during the build.

```sh
npm install -D @docsearch/js@^4.7.1 @docsearch/css@^4.7.1 @docsearch/sidepanel-js@^4.7.1
```

### Shiki

Each highlighter has a 16 MiB cache for repeated code fences. The cache separates source, language and metadata, including line highlights and diffs. Themes, aliases and highlighter settings are isolated per highlighter.

- Set `markdown.highlightCache: false` for a `shikiSetup` callback whose results vary between calls.
- Custom code transformers disable automatic caching. Set `markdown.highlightCache: true` only for deterministic transformers. A custom `markdown.highlight` function manages its own caching.
- `markdown.shikiBundle` defaults to `'full'`. The optional `'web'` bundle uses [Shiki's web subset](https://shiki.style/guide/bundles) plus Rust and PowerShell. Check every fenced language before switching. This setting affects the build process.

### Build acceleration and media

The [incremental pipeline guide](specs/incremental-pipeline.md) covers compiler checkpoints, static articles, verified file reuse, responsive images, fonts, SVG and compression. Keep experimental features disabled during the initial migration so output comparisons isolate the renderer change. Check the [measured results](specs/incremental-results.md) for the cost in cache size and memory.

For local MiniSearch sites, `VIZEDOCS_MANIFEST=1` can decouple locale indexes from the client bundle when the static content and incremental options are enabled. This mode needs separate metadata, a root-relative base and no separate asset host. Only use it when the host sends `Cache-Control: no-cache` for `assets/chunks/metadata.js` and `hashmap.json` so browsers can revalidate the current file map.

## Typed API

Use the Node entry point for builds and local servers. A TypeScript application can validate its options at compile time.

```ts
import { buildSite, previewSite, type Options } from '@remakelive/vizepress'

const options = { root: 'docs', base: '/manual/' } satisfies Options
const { pages, dist } = await buildSite(options)
console.log(pages, dist)

const preview = await previewSite({ ...options, port: 0 })
try {
  console.log(preview.httpServer.address())
  // Run local checks against the preview server here.
} finally {
  await preview.close()
}
```

`buildSite` returns the number of source pages and the resolved output path. `devSite` returns a running Vite server. Await `server.close()` when your automation finishes. The lower-level APIs include `build`, `createServer`, `serve`, `defineConfig`, `defineLoader`, `defineRoutes` and `createContentLoader`. The [source tree](src/node/index.ts) lists the exported Node APIs.
