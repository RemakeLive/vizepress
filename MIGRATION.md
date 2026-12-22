# Move an existing site to VizePress

You can try the renderer with **one dependency change** if your site already uses a compatible Vue version and has its optional integrations installed. Keep the source tree, scripts, theme imports and output directory intact for the first comparison.

| Goal | Dependency name | Config | CLI |
| --- | --- | --- | --- |
| Test an existing site | `vitepress` | `docs/.vitepress/config.ts` | `vitepress build docs` |
| Change the package name first | `@remakelive/vizepress` | `docs/.vitepress/config.ts` | `vizepress build docs` |
| Start a new project or finish the rename | `@remakelive/vizepress` | `docs/.vizepress/config.ts` | `vizepress build docs` |

The examples assume `docs` is your site root. Use your existing root, base path and package manager when they differ. The alpha is distributed as a local archive. An npm registry release is a separate step.

## 1. Save a baseline

Use a disposable copy or worktree. Retain the original manifest, lockfile and configuration. Build the site with its existing renderer. Keep a copy of the entire output **outside** the directory that the next build will replace. Record your source revision, runtime versions and base path.

A typical project uses this command from its package directory.

```sh
npx --no-install vitepress build docs
```

If the project has its own build script, use that script on both sides. It may generate references or assets before the renderer runs. Avoid scripts that also deploy or publish.

## 2. Install the archive under the existing name

Download the [compiled package](https://github.com/RemakeLive/vizepress/releases/download/v0.1.0-alpha.1/remakelive-vizepress-0.1.0-alpha.1.tar.gz) next to the disposable project's `package.json`. Before editing dependencies, download the matching checksum and follow both verification steps in the [alpha.1 release instructions](https://github.com/RemakeLive/vizepress/releases/tag/v0.1.0-alpha.1). Stop if either check fails. Replace the version of the existing `vitepress` entry in its original dependency section. Keep all other entries.

```json
{
  "devDependencies": {
    "vitepress": "file:./remakelive-vizepress-0.1.0-alpha.1.tar.gz"
  }
}
```

Update the copy's lockfile and verify the selected CLI.

```sh
npm install
npx --no-install vitepress --version
npx --no-install vitepress build docs
npx --no-install vitepress preview docs
```

The version command should identify **vizepress**. The package also provides `vizedocs` and `vitepress` executable aliases. Install the archive under one name per project so the package manager and compiler resolve the same copy. Use `dev` and `build` directly. The `init` command creates new sites and rejects an existing configuration.

### Check feature dependencies

- Use Node.js 22.18 or newer and the Vue peer range declared in the package manifest. Local tests use Vue 3.5.47.
- For sites using `markdown.math`, install `markdown-it-mathjax3@^4.3.2`.
- For sites using Algolia, install `@docsearch/js@^4.7.1`, `@docsearch/css@^4.7.1` and `@docsearch/sidepanel-js@^4.7.1`.
- Local search uses MiniSearch. Shiki is included. The optional Rust experiments require no changes for an ordinary migration.

## 3. Compare behavior

With `.vitepress/config.ts` in place, the default output stays in `.vitepress/dist/`. Preserve any explicit `outDir`. Start the development server separately with `npx --no-install vitepress dev docs` and edit a heading or imported component.

Check both the development and static versions.

- Open a deeply nested page directly. Reload it with JavaScript disabled and confirm the article is readable. Enable JavaScript and verify interactive examples, slots and theme controls.
- Compare paths, heading identifiers, link destinations, localized navigation, page titles, descriptions, canonical links and sitemap entries. Check the actual deployment base and 404 behavior.
- Search for translated terms and confirm each result opens the intended heading. Verify private drafts stay out of public output, search and downloads.
- Exercise plugins, data loaders, custom layouts, Markdown includes, highlighted code, math and public assets that your project uses. Inspect browser and build diagnostics.
- Review options written for the official Vue plugin. Vize compiles the Vue components. Compiler-specific plugins and imports from private internals may require changes.

For an automated comparison, run the following from the VizePress checkout with two existing output directories. The comparison reports differences in pages, heading IDs, metadata, links, code and prose. It exits with a nonzero status on differences.

```sh
node tests/compare.ts /path/to/baseline /path/to/candidate
```

The [compatibility report](specs/001-migracion-del-sitio.md) records results for the 2.0 alpha reference, 1.6.4 and Vue3 Carousel. Known 1.x differences include navigation link order, translated alert labels, snippet filenames and some normalized fragments. Check these before accepting a switch.

## 4. Modernize when ready

Keep compatibility mode for as long as your plugins need it. To use the scoped package directly, replace the file dependency key with `@remakelive/vizepress`, keep the archive path and run `npm install` again. Update Node configuration and TypeScript imports to match the installed name. The root exposes the Node API and shared types; import browser composables and components from `/client` when updating source files.

| Existing import | Scoped import |
| --- | --- |
| `vitepress` | `@remakelive/vizepress` |
| `vitepress/client` | `@remakelive/vizepress/client` |
| `vitepress/theme` | `@remakelive/vizepress/theme` |
| `vitepress/theme-without-fonts` | `@remakelive/vizepress/theme-without-fonts` |
| `vitepress/package.json` | `@remakelive/vizepress/package.json` |

Vite recognizes both public import names in bundled Markdown and theme code. Node configuration, standalone scripts, TypeScript tooling and third-party plugins may resolve dependencies before Vite aliases apply. Keep the original installation name if a plugin still requires it.

Update the commands in `package.json` independently of the folder rename.

```json
{
  "scripts": {
    "docs:dev": "vizepress dev docs",
    "docs:build": "vizepress build docs",
    "docs:preview": "vizepress preview docs"
  }
}
```

### Move configuration as one unit

Move the configuration, theme, styles and any imported support files from `docs/.vitepress/` or `docs/.vizedocs/` to `docs/.vizepress/`. Leave generated cache, temporary builds and output behind. If multiple directories contain config files, discovery prefers `.vizepress`, then `.vizedocs`, then `.vitepress`. VizePress selects a single directory, so keep the chosen config and theme together.

Update path references in tooling, ignore rules, import aliases and the static host's output setting. Default output becomes `docs/.vizepress/dist/`. Use `outDir` to keep a custom destination. Run the comparison again after the move.

### Update legacy options gradually

| Existing setting | Preferred spelling |
| --- | --- |
| `markdown.image.lazyLoading` | `markdown.image.lazyLoad` |
| `markdown.codeCopyButtonTitle` | `markdown.codeCopyButton.tooltipText` |
| `themeConfig.outlineTitle` | `themeConfig.outline.label` |
| `themeConfig.lastUpdatedText` | `themeConfig.lastUpdated.text` |
| `themeConfig.algolia` | `themeConfig.search` with `provider: 'algolia'` and the original options |
| `themeConfig.search.options.disableDetailedView: true` | `themeConfig.search.options.detailedView: false` |

Metadata defaults to a separate asset. If the host expects inline metadata, review its script policy before setting `metaChunk: false`. Use the [configuration guide](CONFIGURATION.md) for search options, typed components and source exports.

## Roll back locally

Discard the disposable copy, or restore the original manifest, lockfile, CLI scripts and config directory together. Reinstall from the original lockfile. Rebuild the baseline and compare it with the saved output. A build that fails during rendering leaves the last successful output in place. Restoring the previous dependency tree and source remains a separate step.
