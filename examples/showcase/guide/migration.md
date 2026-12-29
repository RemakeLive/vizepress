# Migrating from VitePress

You can try VizePress without renaming your existing configuration or rewriting your theme. Use a disposable copy. Keep the original manifest, lockfile, site output and build commands for comparison. The goal is a side-by-side check, not a blind switch.

## Keep existing imports

Download the [compiled package](https://github.com/RemakeLive/vizepress/releases/download/v0.1.0-alpha.1/remakelive-vizepress-0.1.0-alpha.1.tar.gz) next to the disposable project's `package.json`. Before editing dependencies, download the matching checksum and follow both verification steps in the [alpha.1 release instructions](https://github.com/RemakeLive/vizepress/releases/tag/v0.1.0-alpha.1). Stop if either check fails. In the disposable copy, replace only the version of the existing `vitepress` dependency. Preserve all other entries.

```json
{
  "devDependencies": {
    "vitepress": "file:./remakelive-vizepress-0.1.0-alpha.1.tar.gz"
  }
}
```

Keep Vue as a project dependency. Run these commands from the copied project. Substitute the original site root if it differs from `docs`.

```sh
npm install
npx --no-install vitepress --version
npx --no-install vitepress build docs
npx --no-install vitepress preview docs
```

Confirm the CLI prints `vizepress`. Existing imports, `.vitepress/config.ts`, theme files and the default `.vitepress/dist/` location remain usable. Keep the original script if it generates additional references before building. Projects that enable math or Algolia need the [optional packages](../reference.md#optional-packages).

## Switch names gradually

The archive provides the `vizepress` CLI and the `vizedocs` and `vitepress` aliases. To change imports, install the archive under `@remakelive/vizepress` instead of the legacy name. Update Node imports and TypeScript types together. Check third-party plugins that import the renderer directly.

| Existing import | New import |
| --- | --- |
| `vitepress` | `@remakelive/vizepress` |
| `vitepress/theme` | `@remakelive/vizepress/theme` |
| `vitepress/client` | `@remakelive/vizepress/client` |
| `vitepress/theme-without-fonts` | `@remakelive/vizepress/theme-without-fonts` |

Move the configuration, theme and custom styles together to `.vizepress/` when ready. Existing `.vizedocs` and `.vitepress` configurations remain supported. When multiple folders contain a config, discovery prefers `.vizepress`, then `.vizedocs`, then `.vitepress`. Update tooling that reads the default output to use `.vizepress/dist/`. Leave generated caches behind.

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

After switching to the scoped name, use the public theme composables. Existing 1.x themes can continue to use the old navigation components and icon paths.

```ts
import { useLocalNav, useSidebar } from '@remakelive/vizepress/theme'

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

## Next steps

Once the copy matches, start a fresh site with [Getting started](./start.md), embed a [live Vue component](./vue.md), or review the [CLI and API](../reference.md).
