# Vize Docs

Vize Docs builds a static documentation site from Markdown and Vue. It uses Vite for development and bundling, Vize for Vue and Markdown compilation, and Vue for server rendering and browser interaction. It runs as an independent package with no TikTools checkout.

**Local alpha** · `@tiktools/vize-docs` is private and unpublished. The compatibility target is [VitePress 2.0.0-alpha.21](https://github.com/vuejs/vitepress/tree/v2.0.0-alpha.21). This is a source fork of its MIT-licensed renderer, theme and tests. The package has no runtime dependency on VitePress or `@vitejs/plugin-vue`. See [compatibility results](specs/001-migracion-del-sitio.md) for the VitePress 1.6.4 and Vue3 Carousel trials and known output differences.

## Run the example

From this repository, use Node 22.18 or newer and Bun. The local tests use Node 26.15.0 and Bun 1.4.4 canary.

```sh
bun ci
npm run example
```

Skip `bun ci` if dependencies are installed. Use `bun ci --offline` with a populated cache. Open the URL Vite prints, normally [http://localhost:5173/](http://localhost:5173/). Stop the server with Ctrl+C. To select a port, run `npm run example -- --host 127.0.0.1 --port 5174`.

Open **Get started**, then **Vue components**. Click **Add one** to test hydration. Press Ctrl+K or Command+K to search for `slots`. Edit [the guide](examples/showcase/guide/start.md) to try hot updates. The [showcase config](examples/showcase/.vitepress/config.ts) defines the navigation, search, math and output options.

To preview the generated HTML independently of the development server, run these commands from the same directory.

```sh
npm run build
node dist/cli.js build examples/showcase
node dist/cli.js preview examples/showcase
```

The static output is in `examples/showcase/.vitepress/dist/`. Preview uses [http://127.0.0.1:4173/](http://127.0.0.1:4173/) by default.

## Try a different project

Once the package is built, run `node dist/cli.js dev examples/guide` or replace `examples/guide` with another example root.

| Project | Base for testing | What to try |
| --- | --- | --- |
| [Showcase](examples/showcase/index.md) | `/` or `/book/` | Custom theme, dark mode, mobile navigation, math, Shiki, scoped slots and local search |
| [Guide](examples/guide/docs/index.md) | `/` | Heading links, public assets and Markdown downloads |
| [Component library](examples/library/docs/index.md) | `/ui/` | Prerendered Vue, interactive state and Markdown edits |
| [Language editions](examples/locales/docs/index.md) | `/product/manual/` | Japanese search, hidden drafts and localized pages |

Use the same `--base` for development, build and preview. For example, run `node dist/cli.js dev examples/library --base /ui/`.

## Evaluate local build performance

Try the [five experimental build libraries](specs/build-libraries.md) for persistent caching, dependency tracking, parallel Vue rendering, smaller static navigation modules and compact search files. The [measured results](specs/build-library-results.md) compare individual options with the combined build.

For repeated builds, see the [incremental pipeline](specs/incremental-pipeline.md) and [measured trade-offs](specs/incremental-results.md). It can reuse unchanged client and server bundles and skip component compilation for fully static articles.

The [Shiki and local search report](specs/lean-search.md) compares two fork revisions on TikTools and measures the default installation, site output and browser transfers separately.

The [production build comparison](specs/static-build.md) covers this fork and VitePress on the same six-language site, including elapsed time, peak memory and emitted bytes.

The default renderer shares page output with local search. The [benchmark report](specs/native-results.md) compares this path with the original fork, two Rust libraries, a WASM query engine and Pagefind. Follow the [experiment guide](bench/README.md) to reproduce the measurements or try a native backend on another site. Ordinary installs and the showcase require no Rust toolchain.

## Use an isolated consumer

Run `npm pack --offline` in this checkout. Copy the resulting archive to a disposable project with Vue 3.5.47 and cached dependencies. In that project, run the following commands.

```sh
npm install --offline --save-dev ./tiktools-vize-docs-0.1.0-alpha.0.tgz
npx --no-install vizedocs init docs
npx --no-install vizedocs dev docs
```

For an existing VitePress project, keep its source and original dependency lock safe. In a disposable copy, replace the `vitepress` entry with `"vitepress": "file:./tiktools-vize-docs-0.1.0-alpha.0.tgz"` and run `npm install --offline`. Existing `vitepress`, `vitepress/theme` and `vitepress/client` imports can then use the same archive. Both CLI names are included. Use one installation name per project.

## Configure a site

Pass the directory containing `index.md` and `.vitepress/config.ts` to the CLI. Start from a minimal TypeScript configuration.

```ts
import { defineConfig } from '@tiktools/vize-docs'

export default defineConfig({
  title: 'Handbook',
  themeConfig: { search: { provider: 'local' } }
})
```

The default theme includes a responsive home page, navigation, sidebar, outline, code groups, local or Algolia search, dark mode and theme slots. The renderer supports locales, rewrites, dynamic routes, content loaders, Markdown plugins, custom Vue layouts, static multipage output, build hooks and sitemaps. Review custom Vue compiler options when moving to Vize. Keep all source files trusted. Vue and configuration code can run during the build.

For a simple project with `docs/index.md` and no root page or config, pass the parent of `docs/`. This enables automatic navigation, `components/*.vue` registration and [public source exports](specs/003-markdown-llms.md). Its output is `dist/vizedocs/`. Each successful build replaces the dedicated output directory. A failed render or build hook leaves the previous site in place.

### Optional features

The default install includes MiniSearch and Shiki. Math and Algolia are optional peers. Projects upgrading from an earlier alpha should install the packages for the features they enable. The repository keeps these packages as development dependencies for the showcase and compatibility tests.

- For `markdown.math: true`, install `npm install -D markdown-it-mathjax3@^4.3.2`.
- For `themeConfig.search.provider: 'algolia'`, install `npm install -D @docsearch/js@^4.7.1 @docsearch/css@^4.7.1 @docsearch/sidepanel-js@^4.7.1`. The integration imports the side panel dynamically, so all three packages must resolve at build time.

Repeated code fences share a 16 MiB cache for each highlighter. The renderer isolates themes, aliases and highlighting settings. The key includes the original source, language and metadata. Set `markdown.highlightCache` to `false` if a custom `shikiSetup` changes its output between calls. Custom code transformers disable automatic caching. Set `highlightCache: true` for deterministic transformers. A custom `markdown.highlight` function retains control over its own caching.

`markdown.shikiBundle` defaults to `'full'`. The optional `'web'` setting uses [Shiki's web subset](https://shiki.style/guide/bundles) plus Rust and PowerShell. Use the default for sites with other bundled languages. This setting affects the build process only.

Local search indexes the full text of eligible sections. Opening search loads the current locale's index. Detailed results fetch a small locale manifest and plain text for the matching documents on demand. Each snippet displays up to 180 characters of context. To omit preview files, use `themeConfig.search.options.detailedView: false`. The dialog uses native modal focus management. Press the arrow keys to select a result, Enter to navigate or Escape to return to the opener.

### Typed API

```ts
import { buildSite, type Options } from '@tiktools/vize-docs'

const options = { root: 'docs', base: '/manual/' } satisfies Options
const { pages, dist } = await buildSite(options)
```

`devSite` and `previewSite` return closable servers. The lower-level `build`, `createServer`, `serve`, `defineConfig`, `defineLoader`, `defineRoutes` and `createContentLoader` APIs are also available. Use client composables in the theme or Markdown.

## Verify locally

Use a warm dependency cache and a locally installed Playwright Chromium runtime for `npm run verify`. It runs the following commands in order.

| Command | Coverage |
| --- | --- |
| `npm run check` | Strict TypeScript 7.1.0-beta, Vize template checks and generated virtual TypeScript |
| `npm test` | Content validation, links and compiler regressions |
| `npm run test:compat` | Upstream unit, TypeScript scaffold, base path, development and production browser suites |
| `npm run test:pack` | Five fresh temporary consumers of the same archive with npm offline and preloaded dependencies |
| `node dist/cli.js build examples/showcase && node tests/browser.ts chromium` | Keyboard navigation, search, responsive layout, hydration and automated accessibility checks |

For all three browser engines, install the matching Playwright browsers and their platform libraries, then run the following commands. Browser installation can download files. The tests themselves use loopback servers.

```sh
npx --no-install playwright install chromium firefox webkit
npm run test:browsers
```

To test a single installed engine, append its name, for example `npm run test:browsers -- firefox`. The [independent pilot instructions](specs/001-migracion-del-sitio.md#independent-projects) cover how to compare existing sites.

The [plan](PLAN.md), [roadmap](ROADMAP.md) and [benchmark protocol](specs/002-vize-rendimiento.md) explain the release criteria. No publishing, deployment or application migration is part of verification.

## Attribution

The source base is [vuejs/vitepress v2.0.0-alpha.21](https://github.com/vuejs/vitepress/tree/v2.0.0-alpha.21). Legacy theme components and icons also use [vuejs/vitepress v1.6.4](https://github.com/vuejs/vitepress/tree/v1.6.4). Adaptations include the compiler bridge, asset handling, staged output, component declarations, local project conventions, TypeScript templates and compatibility tests. The [MIT license](LICENSE), [third-party notices](THIRD-PARTY-NOTICES.md) and [Inter license](src/client/theme-default/fonts/LICENSE.txt) are included.
