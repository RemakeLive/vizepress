# Writing Markdown

## Callouts

::: tip Example
Place a short suggestion beside the step where a reader needs it.
:::

::: warning Check the base
A project hosted at `/manual/` needs the same base in development and production.
:::

::: details Show the Markdown
```md
::: tip Example
Use the same base for both commands.
:::
```
:::

## Code groups

Switch tabs to compare a build command with a typed API call.

::: code-group

```sh [CLI]
npx --no-install vizepress build docs --base /manual/
```

```ts [TypeScript]
import { buildSite } from '@remakelive/vizepress'
await buildSite({ root: 'docs', base: '/manual/' })
```

:::

## Highlight changes {#changes}

```ts
import { defineConfig } from '@remakelive/vizepress'

const previous = defineConfig({ base: '/' }) // [!code --]
const current = defineConfig({ base: '/manual/' }) // [!code ++]

export { previous, current }
```

## Tables

| File | Route |
| --- | --- |
| `index.md` | `/` |
| `guide/index.md` | `/guide/` |
| `guide/start.md` | `/guide/start.html` by default |

With `cleanUrls` enabled, configure the host to serve the matching HTML file for each extensionless URL.

## Math

Install the [optional math package](../reference.md#optional-packages) and set `markdown.math: true`. Write an inline equation such as $a^2+b^2=c^2$ or a separate block.

$$
\sum_{k=1}^n k = \frac{n(n+1)}{2}
$$
