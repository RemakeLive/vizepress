# SPEC-001 · Independent trials and migration

For a new trial, follow the [migration guide](../MIGRATION.md). The historical comparisons below retain the original package names, output directories and commands used in each run.

## Local trial matrix

Use the same archive for every consumer in a run of `npm run test:pack`. A temporary directory for each project is seeded from `bun.lock` with `bun ci --offline`. npm then installs the archive from a file dependency. Browser requests stay on loopback. These runs exercise the installed package with cached dependencies. Cold registry installation remains a release check.

| Consumer | Base | Acceptance checks |
| --- | --- | --- |
| Guide | `/` | Heading route, public download, source export, typed API and rejection of a broken link without losing the prior HTML |
| Component library | `/ui/` | Prerendered counter, Vue state and Markdown hot updates |
| Language editions | `/product/manual/` | Japanese navigation and local search, empty results, hidden drafts and index exclusions |
| Showcase | `/book/` | Scoped install, props, slots, math, clean URLs, mobile menu, dark mode, no-script reading, 404 page, generated scaffold and rollback after a failing `buildEnd` |
| Showcase with legacy imports | `/manual/` | Install as `vitepress` and test its CLI, scaffold, scroll offset, layout composables, old menu components and icon imports, outline, copy text, inline metadata and search options |

## VizePress migration check

On 13 December 2026, we tested VizePress `46fd68a` against VitePress `2.0.0-alpha.21` on Linux x64 with Node.js 26.15.0, Vite 8.4.2 and Vue 3.5.47. A disposable local checkout of TikTools `36be5e576` supplied 481 Markdown files, with 80 per language (English, Spanish, French, Portuguese, Japanese and Chinese) and a shared entry page. We kept the application configuration, theme and imports unchanged. We built the original site, moved its output and cache aside, then pointed the local `vitepress` dependency at VizePress and rebuilt.

[The HTML comparison](../tests/compare.ts) matched all 482 routes, 5,537 heading IDs and 34,621 links, including their order. Metadata, code text and normalized article text also matched. Both builds warned about chunks above 500 kB. Other local checks ran concurrently, so this trial establishes output parity only. Use the [serialized build trials](../bench/README.md) for timing comparisons.

A clean checkout passed `bun ci --offline`, `npm run check`, `npm test` and `npm run test:compat`. TypeScript 7.1.0-beta checked the source, declarations, examples, benchmark tools and test fixtures. Vize and TypeScript checked 107 Vue components. The five archive consumers passed, and the showcase passed keyboard, hydration and accessibility checks in Chromium, Firefox and WebKit.

## Reference comparison

The source reference is [vuejs/vitepress v2.0.0-alpha.21](https://github.com/vuejs/vitepress/tree/v2.0.0-alpha.21). The [source archive](https://codeload.github.com/vuejs/vitepress/tar.gz/refs/tags/v2.0.0-alpha.21) used for the port had SHA-256 `62f8951423d96b80a81b3a8180eff38d6101b811872f77b4c494d66b047b87f7`. Keep its [license](../LICENSE) and [notices](../THIRD-PARTY-NOTICES.md) with the derived work.

The local Linux x64 trial on 13 December 2026 used the tagged documentation, art and base TypeScript configuration with the publishing environment disabled. It included `vitepress-plugin-group-icons@1.7.7`, `vitepress-plugin-llms@1.14.0`, the logos icon set, Vue 3.5.47 and Vite 8.4.2. Build two separate copies with the original package and the candidate installed as `vitepress`. Run `vitepress build docs` in each copy. Then run the following from this repository.

```sh
node tests/compare.ts /path/to/baseline/docs/.vitepress/dist /path/to/candidate/docs/.vitepress/dist
```

The comparison of 282 Markdown files yielded 284 matching HTML paths, 2,546 matching heading IDs within `main` and 14,442 matching anchor destinations across the full pages. Page titles, descriptions, language, direction and whitespace-normalized article text matched. Local Chromium opened the home page, three English guides and Persian, Japanese and Chinese introductions with external requests blocked. The checks found no uncaught browser exceptions or hydration errors on those pages.

This comparison covers server output and selected browser paths. It does not establish pixel equality, exhaustive plugin behavior, live search service integration or performance. Vize handles `vue` options. Check compiler overrides and custom transforms individually. Markdown uses `markdown-it-async` with Markdown-it 14.3.2. Legacy compatibility includes `useSidebar`, `useLocalNav` and `getScrollOffset`. Some third-party themes may depend on private VitePress internals.

## Compatibility suites

`npm run test:compat` maps fixture imports to this package. New projects load `@remakelive/vizepress`. The base and browser fixtures use a local `vitepress` alias to test older imports without installing the upstream renderer. The tests are adapted from the reference tag. They exercise the Vize compiler, TypeScript-only scaffolds and Playwright Chromium. The base suite covers nested mounts, relative URLs, local CDN simulation, asset sharding and multipage builds.

| Suite | Local result |
| --- | --- |
| Unit | 559 passed, two Windows-specific cases skipped on Linux |
| Scaffold | Three TypeScript theme modes passed |
| Base paths | 42 passed |
| Development browser | 76 passed, five production-only cases skipped |
| Production browser | 77 passed, four development-only cases skipped |

The deliberate missing-route and legacy slot tests can produce browser diagnostics. A successful run requires a zero exit code from every suite.

## Independent projects

On 13 December 2026 we built two more sites on Linux x64. Both used unedited upstream documentation in disposable directories. We tested the local archive as a file dependency named `vitepress` alongside Vue 3.5.47. We prepared new test manifests for both sides and kept the baseline lock for rollback.

| Input | SHA-256 of the source archive | Paths and headings in each build |
| --- | --- | --- |
| [VitePress 1.6.4](https://codeload.github.com/vuejs/vitepress/tar.gz/refs/tags/v1.6.4) | `328e0160c5267325844ac32449535d2d9b437a4d7ea5ce6480d54ca731e6f3a8` | 250 HTML pages, 2,146 heading IDs |
| [Vue3 Carousel 0.15.1](https://codeload.github.com/ismail9k/vue3-carousel/tar.gz/refs/tags/v0.15.1) | `1204b33fe922e3e471ccfcf1ff66bdbae6224298e246fed62c84e1e893b2a321` | 12 HTML pages, 83 heading IDs |

1. Copy the VitePress `docs/` directory to `reference/` alongside its original `art/`. Copy the Carousel `docs/` to `docs/`. Make the library's installed `vue3-carousel/dist` available as the sibling `dist/` that its examples import.
2. Use VitePress 1.6.4 in the baseline. The shared dependencies include `vue3-carousel@0.15.1`, `livecodes@0.8.0`, `postcss-rtlcss@5.6.0`, `markdown-it-mathjax3@4.3.2`, `vitepress-plugin-group-icons@1.7.7`, `@iconify-json/logos@1.2.10` and `axe-core@4.10.3`.
3. In the candidate, replace only the renderer dependency with the local archive. The trial used SHA-256 `d0b7c1178d879369f5b0de7a69b0f83250b3f914950dd8ea8f5563eb1b32936d`. Stale npm metadata initially prevented resolution. After refreshing the dependency cache and creating a lock for each project, `npm ci --offline --no-audit --no-fund` installed the candidate's 265 packages from an empty dependency directory. No Bun preloading was needed for this trial.
4. Run `npx --no-install vitepress build docs` and `npx --no-install vitepress build reference` in both directories. Run [the strict comparison](../tests/compare.ts) for each output pair. It reports ordered links, ordered article links and the set of unique destinations per page separately. Any difference yields a nonzero exit status.
5. From the built package checkout, run the following browser checks. The final argument can restrict a run to one browser. External requests are blocked. The checks cover static builds served on loopback and exclude live advertisements, hosted code editors and analytics.

```sh
node tests/pilot.ts carousel /path/to/candidate/docs
node tests/pilot.ts reference /path/to/candidate/reference
```

**Vue3 Carousel.** Titles, descriptions, document language and direction, article text, heading IDs, ordered article links and unique destinations matched on all pages. The strict check reported different full-page anchor sequences on 11 pages out of 12. The original had 279 anchors, including repeated social links in navigation. The newer navigation consolidates these links. Chromium, Firefox and WebKit advanced a live slide, followed the getting-started link, opened a deep link, searched for pagination, opened and dismissed the mobile menu, checked a 404 response and read a page with scripting disabled. For rollback we used the baseline manifest and lock in a fresh copy, installed offline and rebuilt. The strict comparison then matched all 12 pages, 83 headings and 279 anchors.

**VitePress 1.6.4.** Titles, descriptions, language, direction and heading IDs matched. Of the 250 pages, 248 had differences in the full sequence of links against the original 13,684 anchors. Two pages had different article destinations. Both Spanish and Portuguese site configuration guides link to `#descrição`, which the newer Markdown pipeline normalizes to `#descricao`. Neither spelling points to the source heading IDs, `#descripcion` and `#description` respectively. The source files were left unchanged. Article text differed on 22 pages. The newer theme adds snippet filename labels on 21 pages and uses translated alert labels on two Persian pages, with one page in both groups. All seven locale home pages loaded and hydrated in each of the three engines, including the right-to-left Persian edition.

The separate VitePress 1.6.4 Chromium suite passed 34 tests in development and 34 in production. Both runs retained one upstream skip. We enabled the skipped data-loading hot-update case in a separate development run and both data-loading tests passed. The disposable harness used local Vitest and Playwright, blocked external requests and selected `a[role=option]` for local results. The active option now owns the link. The original custom version menu and search configuration ran without edits.

## Browser and accessibility checks

`npm run test:browsers` passed in Chromium 159.0.8154.6, Firefox 159.0 and WebKit 27.2. WebKit needed ICU 74 in the temporary browser installation. The [showcase checks](../tests/browser.ts) cover keyboard focus, skip navigation, search selection, the Vue counter, dark mode, a narrow menu and returning focus after Escape. They reject hydration diagnostics and external requests. Axe 4.10.3 reported no violations for the WCAG 2.0 and 2.1 A and AA rules on the light home page, search dialog, dark article and mobile menu. Manual assistive technology testing remains open.

## Later TikTools consumer

Start after an approved npm release. Pin the new package and capture a baseline at the same source revision. Keep generators, translation metadata, custom components, demo, deployment base and publishing in the application. Verify the shared selector and the English, Spanish, French, Japanese, Portuguese and Chinese editions. Recount the corpus at adoption time.

Compare `docId`, `translationKey`, routes, anchors, navigation, search, canonical and alternate URLs, sitemap, Markdown exports and asset ownership. Review hashes only for changed articles. Regenerate reference material against the source contracts. Run content, generator, demo and assembled-site browser checks. Rehearse rollback against a disposable local target, preserving the release feed and unrelated files.

## Local verification record for `f489c7c`

The clean Git tree `f406d3819c11ed483b1af7aa4c67a2ddffe310f8` passed `bun ci --offline` and `npm run verify`. TypeScript 7.1.0-beta and Vize checked 101 Vue components. All ten local regression tests, the compatibility suites above, five archive consumers and the Chromium accessibility checks passed. We also repeated the VitePress 2 comparison. All 284 paths and their checked content matched.

The clean archive had SHA-256 `f347cedd0cf94c25c8d4b8af5a13baf307e4d98d9c2dceedfc1091f727c48318`. Its extracted file contents matched the independent pilot archive. Only the read permissions on `README.md` differed. These hashes refer to the tested implementation before the subsequent documentation update.

Rebuilding the package originally removed theme CSS while the development server was watching the output. The build now prepares declarations, assets and compiled modules in a temporary directory, updates changed files and removes obsolete files after generation. The running showcase loaded its home page and interactive Vue counter after repeat builds.

## Local verification record for `821f226`

The clean Git tree `df58b2bb3622dddf8df6104e2b4dd02527469ade` passed `bun ci --offline` and `npm run verify`. Vize and TypeScript checked 68 components. The ten local regression tests, compatibility suites and five packed consumer trials passed. The guide retained its prior HTML after a broken internal link. The configured site retained its prior HTML after an intentional failure in `buildEnd`, with no abandoned staging folder.

The clean archive `tiktools-vize-docs-0.1.0-alpha.0.tgz` had SHA-256 `7a3779636d3fcc520c4cf70ea40f93e19d4afe1a0a66c2ef10778e27300b9b39`. The reference site used a local pack of the same tree with identical file contents. Its SHA-256 was `bfda37b5aecc6a493b0c037924d615f64d76d92808d4542cadb4812e1e457331`. The only archive listing difference was the read permission on `README.md`.

For the visual comparison, serve both builds locally. In Chromium, block external requests, use light mode with reduced motion, wait for Vue hydration and font loading, and capture the viewport with animations disabled. Compare `/`, `/guide/getting-started`, `/guide/markdown` and `/fa/guide/what-is-vitepress`.

- At 390 × 900, all four original screenshot pairs matched byte for byte.
- At 1440 × 900, the desktop navigation shows the installed version from `vitepress/package.json`. The candidate displays `0.1.0-alpha.0` and the reference displays `2.0.0-alpha.21`.
- For a second comparison, change only that version label in the temporary browser DOM and wait for network idle. Three desktop screenshots then matched byte for byte. The home page differed at 92 of 1,296,000 pixels around rounded edges and the appearance toggle. The source and generated sites retained their actual versions.

All verification took place locally. No application, deployment, public service or npm registry changes were made.
