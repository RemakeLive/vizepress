# SPEC-001 · Independent trials and migration

## Local trial matrix

Use the same archive for every consumer in a run of `npm run test:pack`. A temporary directory for each project is seeded from `bun.lock` with `bun ci --offline`. npm then installs the archive from a file dependency. Browser requests stay on loopback. These runs exercise the installed package with cached dependencies. Cold registry installation remains a release check.

| Consumer | Base | Acceptance checks |
| --- | --- | --- |
| Guide | `/` | Heading route, public download, source export, typed API and rejection of a broken link without losing the prior HTML |
| Component library | `/ui/` | Prerendered counter, Vue state and Markdown hot updates |
| Language editions | `/product/manual/` | Japanese navigation and local search, empty results, hidden drafts and index exclusions |
| Showcase | `/book/` | Scoped install, props, slots, math, clean URLs, mobile menu, dark mode, no-script reading, 404 page, generated scaffold and rollback after a failing `buildEnd` |
| Showcase with legacy imports | `/manual/` | Install the archive as `vitepress`, build with the compatibility bin and test existing theme imports, scroll offset, layout composables and scaffold resolution |

## Reference comparison

The source reference is [vuejs/vitepress v2.0.0-alpha.21](https://github.com/vuejs/vitepress/tree/v2.0.0-alpha.21). The [source archive](https://codeload.github.com/vuejs/vitepress/tar.gz/refs/tags/v2.0.0-alpha.21) used for the port had SHA-256 `62f8951423d96b80a81b3a8180eff38d6101b811872f77b4c494d66b047b87f7`. Keep its [license](../LICENSE) and [notices](../THIRD-PARTY-NOTICES.md) with the derived work.

The local Linux x64 trial on 13 December 2026 used the tagged documentation, art and base TypeScript configuration with the publishing environment disabled. It included `vitepress-plugin-group-icons@1.7.7`, `vitepress-plugin-llms@1.14.0`, the logos icon set, Vue 3.5.47 and Vite 8.4.2. Build two separate copies with the original package and the candidate installed as `vitepress`. Run `vitepress build docs` in each copy. Then run the following from this repository.

```sh
node tests/compare.ts /path/to/baseline/docs/.vitepress/dist /path/to/candidate/docs/.vitepress/dist
```

The comparison of 282 Markdown files yielded 284 matching HTML paths, 2,546 matching heading IDs within `main` and 14,442 matching anchor destinations across the full pages. Page titles, descriptions, language, direction and whitespace-normalized article text matched. Local Chromium opened the home page, three English guides and Persian, Japanese and Chinese introductions with external requests blocked. The checks found no uncaught browser exceptions or hydration errors on those pages.

This comparison covers server output and selected browser paths. It does not establish pixel equality, exhaustive plugin behavior, live search service integration or performance. Vize handles `vue` options. Check compiler overrides and custom transforms individually. Markdown uses `markdown-it-async` with Markdown-it 14.3.2. Legacy compatibility includes `useSidebar`, `useLocalNav` and `getScrollOffset`. Some third-party themes may depend on private VitePress internals.

## Compatibility suites

`npm run test:compat` creates a temporary alias pointing to this package for fixture imports. The tests are adapted from the reference tag. They exercise the Vize compiler, TypeScript-only scaffolds and Playwright Chromium. The base suite covers nested mounts, relative URLs, local CDN simulation, asset sharding and multipage builds.

| Suite | Local result |
| --- | --- |
| Unit | 518 passed, two Windows-specific cases skipped on Linux |
| Scaffold | Three TypeScript theme modes passed |
| Base paths | 42 passed |
| Development browser | 76 passed, five production-only cases skipped |
| Production browser | 77 passed, four development-only cases skipped |

The deliberate missing-route and legacy slot tests can produce browser diagnostics. A successful run requires a zero exit code from every suite.

## Next independent trial

Use an existing component library in another disposable project. Inventory plugins, redirects, theme slots, public assets and browser-only dependencies. Compare the same sources with the original lock and the release archive. Exercise keyboard navigation, deep links, search, a missing page, a no-script visit and an interactive component. Record all required edits, restore the original dependencies and verify the baseline.

## Later TikTools consumer

Start after an approved npm release. Pin the new package and capture a baseline at the same source revision. Keep generators, translation metadata, custom components, demo, deployment base and publishing in the application. Verify the shared selector and the English, Spanish, French, Japanese, Portuguese and Chinese editions. Recount the corpus at adoption time.

Compare `docId`, `translationKey`, routes, anchors, navigation, search, canonical and alternate URLs, sitemap, Markdown exports and asset ownership. Review hashes only for changed articles. Regenerate reference material against the source contracts. Run content, generator, demo and assembled-site browser checks. Rehearse rollback against a disposable local target, preserving the release feed and unrelated files.

## Local verification record for `821f226`

The clean Git tree `df58b2bb3622dddf8df6104e2b4dd02527469ade` passed `bun ci --offline` and `npm run verify`. Vize and TypeScript checked 68 components. The ten local regression tests, compatibility suites and five packed consumer trials passed. The guide retained its prior HTML after a broken internal link. The configured site retained its prior HTML after an intentional failure in `buildEnd`, with no abandoned staging folder.

The clean archive `tiktools-vize-docs-0.1.0-alpha.0.tgz` had SHA-256 `7a3779636d3fcc520c4cf70ea40f93e19d4afe1a0a66c2ef10778e27300b9b39`. The reference site used a local pack of the same tree with identical file contents. Its SHA-256 was `bfda37b5aecc6a493b0c037924d615f64d76d92808d4542cadb4812e1e457331`. The only archive listing difference was the read permission on `README.md`.

For the visual comparison, serve both builds locally. In Chromium, block external requests, use light mode with reduced motion, wait for Vue hydration and font loading, and capture the viewport with animations disabled. Compare `/`, `/guide/getting-started`, `/guide/markdown` and `/fa/guide/what-is-vitepress`.

- At 390 × 900, all four original screenshot pairs matched byte for byte.
- At 1440 × 900, the desktop navigation shows the installed version from `vitepress/package.json`. The candidate displays `0.1.0-alpha.0` and the reference displays `2.0.0-alpha.21`.
- For a second comparison, change only that version label in the temporary browser DOM and wait for network idle. Three desktop screenshots then matched byte for byte. The home page differed at 92 of 1,296,000 pixels around rounded edges and the appearance toggle. The source and generated sites retained their actual versions.

All verification took place locally. No application, deployment, public service or npm registry changes were made.
