# VizePress

Build a searchable static site from Markdown and Vue components. Vite serves the development site and bundles the browser and server code. Vize compiles Vue components, including the ones generated from Markdown. Vue renders HTML for each page and hydrates interactive examples in the browser.

**First alpha** · [Documentation](https://remakelive.github.io/vizepress/) · [Live Vue demo](https://remakelive.github.io/vizepress/guide/vue#props-and-slots) · [Download the installable archive](https://github.com/RemakeLive/vizepress/releases/download/v0.1.0-alpha.0/remakelive-vizepress-0.1.0-alpha.0.tar.gz) · [SHA-256](https://github.com/RemakeLive/vizepress/releases/download/v0.1.0-alpha.0/remakelive-vizepress-0.1.0-alpha.0.tar.gz.sha256)

The GitHub release includes the compiled CLI, theme, templates and TypeScript declarations. The package is unpublished on the npm registry. Use Node.js 22.18 or newer. Installing the archive requires npm access to its dependencies or a populated cache. No Rust toolchain or TikTools checkout is required.

[Run the showcase](#run-the-showcase) · [Create a site](#create-a-site) · [Migrate an existing site](MIGRATION.md) · [Configure a project](CONFIGURATION.md) · [Review benchmarks](specs/README.md)

## Run the showcase

Use Node.js 22.18 or newer and Bun. Clone the repository once, then install the locked dependencies and start the development server.

```sh
git clone https://github.com/RemakeLive/vizepress.git
cd vizepress
bun ci
npm run example
```

If you already have this checkout, start at `bun ci`. Use `bun ci --offline` if the cache is populated. The example command builds the renderer and starts Vite. Open the URL it prints, usually [http://localhost:5173/](http://localhost:5173/). To select a port, run `npm run example -- --host 127.0.0.1 --port 5174`.

1. Choose **Get started**, then **Vue components**. Click **Add one** to see the count change.
2. Press Ctrl+K or Command+K and search for `slots`. Select a result with the arrow keys and press Enter.
3. Edit [the guide](examples/showcase/guide/start.md) to try a live update. The [site configuration](examples/showcase/.vizepress/config.ts) controls navigation, search, math and public exports.

Stop the server with Ctrl+C. Build and preview the static output from the repository root.

```sh
node dist/cli.js build examples/showcase
node dist/cli.js preview examples/showcase
```

The site is in `examples/showcase/.vizepress/dist/`. Preview listens on [http://127.0.0.1:4173/](http://127.0.0.1:4173/) by default.

## Create a site

Use Node.js 22.18 or newer. Save the [compiled package](https://github.com/RemakeLive/vizepress/releases/download/v0.1.0-alpha.0/remakelive-vizepress-0.1.0-alpha.0.tar.gz) and its [checksum](https://github.com/RemakeLive/vizepress/releases/download/v0.1.0-alpha.0/remakelive-vizepress-0.1.0-alpha.0.tar.gz.sha256) in an empty project directory. Keep the archive compressed. The first alpha predates build attestations. Its checksum detects corruption but cannot authenticate the publisher.

For [releases](https://github.com/RemakeLive/vizepress/releases) with build provenance, use the commands in the release notes for your version. Run both the checksum check and `gh attestation verify` with an authenticated GitHub CLI before installing. Stop if either check fails. See [Verify archive provenance](RELEASING.md#verify-archive-provenance) for details.

For the first alpha only, check the download and install it as a local file from that directory.

```sh
sha256sum -c remakelive-vizepress-0.1.0-alpha.0.tar.gz.sha256
npm init -y
npm pkg set type=module
npm install vue@3.5.47
npm install --save-dev ./remakelive-vizepress-0.1.0-alpha.0.tar.gz
npx --no-install vizepress init docs
npx --no-install vizepress dev docs
```

On macOS, use `shasum -a 256 -c` for the checksum. On Windows, compare the output of `Get-FileHash -Algorithm SHA256` on the archive with the digest in the checksum file. Keep the archive available at the same path for subsequent installations.

Choose the named package asset on the release page. GitHub's automatic source archives require a separate build. See [Release and Pages workflows](RELEASING.md) to reproduce the package from source.

Accept `docs` as the Markdown directory and choose the default theme. Edit `docs/index.md` to change the home page. The scaffold uses TypeScript. A minimal `docs/.vizepress/config.ts` can be as short as this.

```ts
import { defineConfig } from '@remakelive/vizepress'

export default defineConfig({
  title: 'Handbook',
  themeConfig: { search: { provider: 'local' } }
})
```

Run `npx --no-install vizepress build docs` and `npx --no-install vizepress preview docs` to check the generated site. Reserve the output directory for generated files. A successful build replaces its contents, and a failed render leaves the previous site available.

## Migrate an existing site

To evaluate the renderer with minimal edits, install the archive under your existing `vitepress` dependency name in a disposable copy. Keep the `.vitepress` folder, scripts, imports, and output paths. The archive also provides the `vitepress` and `vizedocs` CLI aliases and supports existing `.vizedocs` configurations. The [migration guide](MIGRATION.md) covers the exact manifest edit, optional features, 1.x settings, checks and rollback.

VizePress is a source fork of [VitePress 2.0.0-alpha.21](https://github.com/vuejs/vitepress/tree/v2.0.0-alpha.21). The runtime has no dependency on VitePress or `@vitejs/plugin-vue`. Review custom compiler transforms before switching. See [compatibility results](specs/001-migracion-del-sitio.md) for measured differences on 1.x sites.

## Explore the examples

Run `npm run build` once, then start an example from this repository with `node dist/cli.js dev <root>`. Use the same `--base` for development, build and preview. For example, try `node dist/cli.js dev examples/library --base /ui/`.

| Project | Root | What to try |
| --- | --- | --- |
| [Showcase](examples/showcase/index.md) | `examples/showcase` | Custom theme, math, Shiki, Vue components and local search |
| [Guide](examples/guide/docs/index.md) | `examples/guide` | Heading links, public assets and Markdown downloads |
| [Component library](examples/library/docs/index.md) | `examples/library` | Prerendered counter, interactive state and live updates |
| [Language editions](examples/locales/docs/index.md) | `examples/locales` | Japanese search, hidden drafts and localized pages |

## Choose a guide

- [Configuration and API](CONFIGURATION.md) explains roots, themes, local search, optional math and Algolia, public exports, TypeScript APIs and preview.
- [Migration](MIGRATION.md) walks through compatibility mode and an optional move to the scoped package name.
- [Incremental builds](specs/incremental-pipeline.md) explains how to test compiler caching, bundle reuse, output verification and media options. Review [the measured trade-offs](specs/incremental-results.md) before enabling them.
- [Technical documentation](specs/README.md) links to the compatibility matrix, public content rules, architecture and performance reports.
- [Benchmark commands](bench/README.md) explain how to reproduce the measurements locally.

## Verify locally

The locked toolchain uses TypeScript 7.1.0-beta. With cached dependencies and Playwright Chromium installed, run `npm run verify`. The tests use disposable projects and loopback servers. Verification does not publish a package or deploy a site.

| Command | What it checks |
| --- | --- |
| `npm run check` | Strict TypeScript for source, declarations, scripts, benchmarks, showcase settings and compatibility tests, plus Vize and virtual TypeScript for Vue components |
| `npm test` | Content, internal links and compiler regressions |
| `npm run test:compat` | Upstream unit, scaffold, base path, development and production browser suites |
| `npm run test:pack -- [archive]` | Five isolated consumers of a supplied archive, or a freshly packed archive if omitted |
| `npm run test:package-smoke -- <archive>` | Clean npm install and CLI build on the current Node.js version |
| `npm run test:search` | Cache reuse, exclusions, fallback and live index updates |
| `npm run test:browsers` | Keyboard navigation, responsive layout, hydration and automated accessibility in Chromium, Firefox and WebKit |
| `npm run test:pipeline` | Incremental edits, renames, deletions, prefetch and rollback |

The full verification command runs the Chromium showcase checks. For all three engines, install the matching browsers and their system libraries, then run `npm run test:browsers`. The command `npx --no-install playwright install chromium firefox webkit` can download browser binaries. Use `npm run test:browsers -- firefox` to select one engine.

See [the plan](PLAN.md) and [roadmap](ROADMAP.md) for release criteria and remaining work.

## Attribution

The renderer, theme and tests derive from [vuejs/vitepress v2.0.0-alpha.21](https://github.com/vuejs/vitepress/tree/v2.0.0-alpha.21). Legacy components and icons also use [vuejs/vitepress v1.6.4](https://github.com/vuejs/vitepress/tree/v1.6.4). Adaptations include the Vize bridge, asset handling, staged output, type declarations, TypeScript templates, local project conventions and compatibility tests. See the [MIT license](LICENSE), [third-party notices](THIRD-PARTY-NOTICES.md) and [Inter license](src/client/theme-default/fonts/LICENSE.txt).
