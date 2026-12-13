# CLI and API

## Commands

| Command | Purpose |
| --- | --- |
| `vizedocs init` | Create a project from a template. |
| `vizedocs dev docs` | Start Vite for the docs root. |
| `vizedocs build docs` | Render pages and browser assets. |
| `vizedocs preview docs` | Serve the output locally. |

## Typed API

```ts
import { buildSite, type Options } from '@tiktools/vize-docs'

const options = { root: 'docs', base: '/manual/' } satisfies Options
const { dist, pages } = await buildSite(options)
```

## Content exports

Enable `markdownExports: true` to write `llms.md`, `search.json` and files under `markdown/`. Only enable this for reviewed public sources. Set `search: false` on pages to omit from the generated index and downloads.
