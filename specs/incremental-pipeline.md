# Incremental documentation builds

The [local comparison](incremental-results.md) measures this experiment against the previous cached renderer. The six modules are package subpaths of `@remakelive/vizepress`. They are independent of any application checkout. All build and browser changes below are optional.

## Run the showcase twice

Start in the renderer repository with the locked dependencies installed. Leave the generated cache and output in place between builds.

```sh
npm run build
(
  export VIZEDOCS_INCREMENTAL=showcase-v1 VIZEDOCS_CONTENT=1
  export VIZEDOCS_COMPILER=1 VIZEDOCS_OUTPUT=1 VIZEDOCS_WORKERS=4
  VIZEDOCS_PROFILE=/tmp/showcase-cold.json node dist/cli.js build examples/showcase
  VIZEDOCS_PROFILE=/tmp/showcase-warm.json node dist/cli.js build examples/showcase
)
```

The commands use Node's built-in hashing and compression by default. To use the optional Rust accelerators, run `npm run native:build` and export `VIZEDOCS_ADDON="$PWD/target/release/docs.node"` before the subshell. The build uses TypeScript fallbacks if the binding is missing. Ordinary installations need no Cargo toolchain.

## Decide what to reuse

| Module | Opt in | Work avoided |
| --- | --- | --- |
| `docs-content` | `VIZEDOCS_CONTENT=1` | Render Markdown with the existing plugins and Shiki. If Vue's parser reduces the entire generated article to a single static group, emit its page data and HTML directly. The router uses Vue static nodes for hydration and navigation. |
| `docs-incremental` | `VIZEDOCS_INCREMENTAL=your-version` plus `VIZEDOCS_CONTENT=1` | Save the client and server build outputs separately. Each unchanged target skips the Vite build. A changed static article can reuse the server bundle. By default, local search requires a new client bundle on a text edit. See [separate search assets](#separate-search-assets) to reuse both bundles. |
| `docs-compiler` | `VIZEDOCS_COMPILER=1` with the incremental or existing disk cache | Cache self-contained Markdown module code separately for each Vize target. Inputs include generated source and media settings. Styles, external components, user scripts and unsupported transformations stay with Vize. |
| `docs-output` | `VIZEDOCS_OUTPUT=1` | Compare generated files with a content manifest using BLAKE3 in the addon or SHA-256 in Node. Attempt a copy-on-write clone, verify the result byte for byte and regenerate missing or damaged files. |
| `docs-assets` | `assetPipeline` in site config | Generate selected responsive images and font subsets, trim SVG, share identical files and produce compressed sidecars. |
| `docs-prefetch` | `router.prefetchLinks: 'intent'` | Wait for sustained hover, keyboard focus or pointer press before downloading a linked page module. |

The incremental version enables the [persistent cache](build-libraries.md). Use a private cache directory per checkout. Bump the version after changing the renderer, toolchain, lockfile, environment, custom plugin behavior or external data that a hook reads. Only use this mode with deterministic hooks. The cache fingerprints site inputs, config dependencies and resolved files observed in each bundle. Dynamic imports discovered outside the build graph, newly matched glob files and data read privately by plugins may require a version change.

Vite and Rolldown still create changed bundles. The checkpoint saves output needed by the renderer and the input fingerprints. It holds no running server or native compiler handles. A fresh CLI process reads it on the next build. A Vue component or stylesheet edit invalidates targets that tracked that file. Pages with Vue bindings, custom scripts or media that needs asset resolution keep their component path. Source maps, dynamic routes, multipage mode, custom Vite plugins and several other overrides disable the static split. Configurations with custom HTML transformations use the ordinary writer.

The output manifest covers client assets and generated page HTML. The stage still needs a complete file tree. Public files, metadata, hooks and other outputs can incur I/O even when the profile reports zero `outputWritten`. A changed hash map can update HTML on many pages. Files removed from the site disappear on successful replacement. An unsuccessful render leaves the previous site intact. The writer never shares a writable inode with the previous site.

## Separate search assets

Add `VIZEDOCS_MANIFEST=1` to the subshell above to test this option with MiniSearch. A static text edit can change the localized index, preview text, article and navigation map without bundling the entire client again. The same Markdown records, custom search renderer, exclusions and tokenizer feed both modes. Only the current locale's index loads on search, and the preview loader still fetches documents on demand.

The mode requires the incremental checkpoint, the static split, local search, the default external metadata script and a root-absolute base. It falls back to normal bundling with relative bases, a custom asset origin, native search, records export or an ineligible build. Dynamic Vue or theme edits can still require a bundle rebuild.

**Hosting requirement**. Revalidate HTML, `hashmap.json` and `assets/chunks/metadata.js` on every navigation using `Cache-Control: no-cache` or equivalent. Replace `assets` with your configured assets directory. The metadata URL stays stable so unchanged HTML can be reused. It points at content-hashed page modules and locale files, which can use immutable caching. The local preview server applies this rule. Keep the option off on hosts that force immutable caching on all scripts. Deploy the full output together if you later enable this setting in production.

The [manifest comparison](manifest-results.md) records the trade-offs. Roll back by removing `VIZEDOCS_MANIFEST` and rebuilding. The regular client then uses fingerprinted metadata and Vite's bundled search loaders.

## Optional media and navigation

In the consuming site's TypeScript config, select only files that actually exist under its public directory. The following example assumes the site has a banner, a logo and a font licensed for subsetting.

```ts
import { defineConfig } from '@remakelive/vizepress'

export default defineConfig({
  base: '/manual/',
  router: { prefetchLinks: 'intent' },
  assetPipeline: {
    images: {
      files: ['banner.png'],
      widths: [480, 960],
      formats: ['avif', 'webp'],
      sizes: '(max-width: 960px) 100vw, 960px'
    },
    svg: ['logo.svg'],
    fonts: [{ file: 'brand.woff2', family: 'BrandTitle', text: 'My Manual' }],
    deduplicate: true,
    precompress: ['br', 'gzip']
  }
})
```

- Use a root-relative base and reference the original in Markdown as `![Banner](/banner.png)`. The renderer keeps the original image for fallback. It skips animated or rotated inputs and caps variants at the source width. The image converter loads `sharp` from the site. SVG cleanup loads `svgo` there too.
- Font subsets require `pyftsubset` on PATH with WOFF2 support. Apply the new family in your theme to the exact text covered by the subset. Test other languages with a fallback font. The original file remains available.
- Hard links only save disk space where supported. Hosting systems may upload each path separately. Smaller Brotli and gzip sidecars are written for eligible text files of at least 512 bytes. Configure content negotiation on the server before enabling them. Variants and sidecars increase raw output size.
- Intent prefetch waits 80 ms on hover. Keyboard focus and pointer press get high priority. The queue limits concurrent requests to two and remembers 32 recently visited or successfully fetched URLs. It cancels stale work on departure, navigation or visibility changes. It skips offline, data saver and reported 2G/3G connections. Reuse of downloaded bytes depends on HTTP caching.

## Verification and rollback

Run `npm run test:pipeline` with Playwright Chromium installed. For media coverage, install `sharp@0.34.5` and `svgo@4.0.2` in a disposable directory with a package manifest. Put FontTools 4.69.1 with WOFF support on PATH. Run `DOCS_MEDIA_ROOT=/path/to/directory npm run test:pipeline -- --media`. The test makes a temporary site, edits an include and a Vue component, induces a dead link and checks the surviving build in Chromium. See [benchmark instructions](../bench/README.md#measure-the-incremental-pipeline) for the paired and synthetic runs.

To roll back, leave the subshell, remove the optional site settings and rebuild with `node dist/cli.js build examples/showcase` or the equivalent for your site. Unset any separately exported `VIZEDOCS_*` options first. The regular build ignores the checkpoint.
