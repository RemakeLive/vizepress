# Vize Docs

Vize Docs is a standalone static documentation generator built with TypeScript 7.1, Vite and Vize. It turns Markdown and Vue components into HTML that readers can open before the browser loads Vue. Its first intended application consumer is TikTools.

**Local alpha.** The provisional package name is `@tiktools/vize-docs`. The package is private, unpublished and under evaluation in this independent repository. No TikTools checkout is needed. The [plan](PLAN.md) and [roadmap](ROADMAP.md) define the release and adoption gates.

## Try an example locally

The tested environment uses Node 26.15.0, Bun 1.4.4 canary and npm 12.2.3. Use a local Bun cache containing the locked dependencies. The browser suite also needs a locally installed Playwright Chromium runtime.

```sh
bun ci --offline
npm run check
npm test
npm run build
node dist/cli.js dev examples/guide
```

Open the loopback URL printed by Vite. For static output, use the same base at build and preview time.

```sh
node dist/cli.js build examples/library --base /ui/
node dist/cli.js preview examples/library --base /ui/
```

Run `npm run test:pack` to pack once and test three separate npm installations in temporary directories. The harness preloads locked dependencies from the local cache and runs Chromium against loopback servers. It never publishes the package.

| Project | Base | What to check |
| --- | --- | --- |
| [Guide](examples/guide/docs/index.md) | `/` | Follow a link to a heading and download a public file. |
| [Component library](examples/library/docs/index.md) | `/ui/` | Inspect the prerendered counter, click it and edit Markdown in development. |
| [Language editions](examples/locales/docs/index.md) | `/product/manual/` | Open the Japanese guide and search for `設定`. |

## Use the local archive in another sandbox

Run `npm pack --offline` here. In a separate test project with Vue 3.5.47 and cached dependencies, install the resulting file using `npm install --offline --save-dev /absolute/path/to/package.tgz`. Create `docs/index.md` and run `./node_modules/.bin/vizedocs build`. Keep the output directory `dist/vizedocs/` dedicated to this generator. Each successful build replaces it.

The package also exposes a typed API.

```ts
import { buildSite, type Options } from '@tiktools/vize-docs'

const options = { root: './handbook', base: '/manual/' } satisfies Options
const { pages, dist } = await buildSite(options)
```

Use trusted Markdown and Vue components. The alpha supports a [limited content format](specs/003-markdown-llms.md). Full VitePress compatibility, npm publication and application adoption remain future work.
