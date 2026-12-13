# Migrating from VitePress

Work in a disposable copy. Keep the original site and its dependency lock available for comparison.

## Keep existing imports

Use the local npm archive under the package alias `vitepress` when the project imports from `vitepress` or `vitepress/theme`. Keep Vue as a project dependency. Run the existing dev and build commands and confirm the CLI prints `vizedocs`.

## Review a 1.x configuration

Existing projects can keep these settings during a local trial. When updating the configuration, use the current names in the right column.

| VitePress 1.x setting | Current setting |
| --- | --- |
| `markdown.image.lazyLoading` | `markdown.image.lazyLoad` |
| `markdown.codeCopyButtonTitle` | `markdown.codeCopyButton.tooltipText` |
| `themeConfig.outlineTitle` | `themeConfig.outline.label` |
| `themeConfig.lastUpdatedText` | `themeConfig.lastUpdated.text` |
| `themeConfig.algolia` | `themeConfig.search` with `provider: 'algolia'` and the existing options |
| `themeConfig.search.options.disableDetailedView: true` | `themeConfig.search.options.detailedView: false` |

Page metadata is a separate asset by default. Set `metaChunk: false` if your host expects inline metadata. Review its script policy first.

Use the public theme composables for new code. The old navigation components and icon paths are available for existing themes.

```ts
import { useLocalNav, useSidebar } from 'vitepress/theme'

export function useNavigation() {
  const { hasSidebar, toggle } = useSidebar()
  const { hasLocalNav } = useLocalNav()
  return { hasSidebar, hasLocalNav, toggle }
}
```

## Check custom behavior

Compare links, locale roots, redirects, heading IDs and search results. Open a page with an interactive example, reload and inspect the console for hydration errors. Test under the deployment base.

::: warning Compiler options
Vize handles Vue compilation. Review options specific to the official Vue plugin and any custom transforms before switching a project.
:::

## Restore the baseline

Discard the copy or restore the original manifest, lockfile and build artifacts. The alpha is for local testing.
