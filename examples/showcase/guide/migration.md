# Migrating from VitePress

Work in a disposable copy. Keep the original site and its dependency lock available for comparison.

## Keep existing imports

Use the local npm archive under the package alias `vitepress` when the project imports from `vitepress` or `vitepress/theme`. Keep Vue as a project dependency. Run the existing dev and build commands and confirm the CLI prints `vizedocs`.

## Check custom behavior

Compare links, locale roots, redirects, heading IDs and search results. Open a page with an interactive example, reload and inspect the console for hydration errors. Test under the deployment base.

::: warning Compiler options
Vize handles Vue compilation. Review options specific to the official Vue plugin and any custom transforms before switching a project.
:::

## Restore the baseline

Discard the copy or restore the original manifest, lockfile and build artifacts. The alpha is for local testing.
