# SPEC-002 · Vite, Vize, and performance

**Status.** The local build experiment passed the proposed speed target. Browser and CI checks passed on the staged branch. Live verification is deferred.

## Toolchain and compiler ownership

Use standard Vite for the documentation workspace. Pin a compatible Node.js runtime, Bun package manager, Vite, Vue, Vue type checker, `@vizejs/vite-plugin`, and its native packages through the existing workspace configuration and lockfile. Run the Vize build under Node and verify the native module loads on the actual CI and supported documentation development platforms. Use the existing Bun task commands to dispatch the docs build. The pilot records the supported version matrix and exact commands. Vize's upstream documentation describes its integration as under active development. [Vize plugin for Vite](https://vizejs.dev/guide/vite-plugin/)

Configure Vize as the sole SFC compiler in the candidate's server and browser builds. Restrict its source scan to the docs components, examples, and Vue modules they import. Keep Vue resolution deduplicated and preserve the docs alias to the web source. Use Vue 3's standard DOM rendering mode and keep the existing Vue type checker. Build the control variant with the official Vue plugin and identical inputs and settings.

## Build and development integration

1. Compile the docs renderer's server entry through Vite. At build time, render known Vue blocks from their structured props and slots using the existing components. Compile the client entry through Vite and let it hydrate the same blocks from the same locale, base, and serialized data. Use a stable per-block ID prefix where IDs are generated. Wire the existing styles and script entries via Vite's asset manifest and verify chunk and CSS dependencies under the site base. [Vite SSR and prerendering](https://vite.dev/guide/ssr.html) · [Vite asset manifest integration](https://vite.dev/guide/backend-integration.html)
2. Scope a compatibility alias to docs builds for the existing `useData().lang` and `withBase()` calls in `DemoFrame`, `DocsHome`, and `ReleaseList`. Use the same per-page locale and shared `siteConfig()` base on both sides. Check named and scoped slots, including the landing page action link, and preserve static and bound literal props used by `DemoFrame`. Keep the registry explicit and report an unsupported component, binding, or slot with its source path.
3. Use Vite dev middleware to render the same manifest routes with the development asset entry. Invalidate affected routes on content and generated-reference changes. Check that adding, renaming, or removing a source invalidates navigation and search dependencies. Verify template and style HMR on reachable SFCs and include changes with the full development workflow. [Vite JavaScript API](https://vite.dev/guide/api-javascript)
4. Verify scoped CSS, template asset URLs, source maps, valid server markup, and hydration without browser warnings. Compare script and stylesheet requests on a plain article and on interactive pages. Record the actual compiler invoked in both builds. Keep the Vite SSR output and compiler caches outside the publication tree.

## Performance experiment

| Configuration | Comparison |
| --- | --- |
| A. Current VitePress | Baseline for the documentation build, first preview request, and edit-to-visible latency. |
| B. Candidate renderer + `@vitejs/plugin-vue` | Isolates the change in rendering and packaging when compared with A. |
| C. Same candidate renderer + `@vizejs/vite-plugin` | Isolates Vize's contribution when compared with B, using the same inputs, routes, Vue entry points, and browser target. |

Measure the pilot for feedback and use the full corpus for adoption. Run on the same runner with the same content, reference outputs, demo fixture, deployment base, and browser version. Build A from the same revision as B and C when the renderers coexist, or record the exact source revisions and verify that the content and reference inputs match. Rotate configuration order and collect seven runs per configuration and cache condition. Document cold-cache and warm-cache setup and record dependency installation separately.

Report median, range, failures, and peak memory. Time the full docs build, content preparation, Vue compilation, first successful preview load, and the visible result after editing Markdown and a Vue template or style. Measure the demo build separately. Report transferred JS and CSS on the selector, a plain article, and an interactive article.

## Adoption criteria

- All compatibility checks in [SPEC-001](001-migracion-del-sitio.md) and [SPEC-003](003-markdown-llms.md) pass in configuration C, including the clean CI build and assembled-site Playwright suite.
- Confirm the performance target after measuring A and before evaluating the final candidate. The proposed target is at least a 20% reduction in median full docs build time or Markdown edit-to-visible latency. Document any trade-offs in the other metric, memory, and initial transfer size.
- C must show a reproducible Vue compilation improvement over B with comparable edit and preview responsiveness. Treat a difference within normal run-to-run variation as inconclusive. If C fails, preserve the baseline publishing path and use B to diagnose the failing compiler behavior.

## Local results on December 13, 2026

The baseline used TikTools-app `36be5e576`. Both candidate configurations used `f531f2dbf`. A Git diff confirmed identical article, generated reference, and theme component inputs. This run used the same AMD BC-250 desktop with 12 logical CPUs, 14 GiB RAM, Linux 7.3.8-1-cachyos, Node 26.15.0, Bun reporting 1.4.4 (canary build 11c367163), Vite 8.4.2, Vue 3.5.47, Vize plugin 0.898.0, and Playwright 1.65.2 with Chromium.

Run A with `bun run --cwd docs build` from the baseline. Run B with `DOCS_COMPILER=vue bun run --cwd docs candidate:build` and C with `bun run --cwd docs candidate:build` from the candidate. Rotate ABC, BCA, CAB for seven rounds on a single machine. Each run starts a new process with installed dependencies and persistent filesystem and compiler caches. Each build regenerates its output tree. The build timings include rendering and packaging. The demo, installation, source validation, and verification are separate tasks.

| Build | Median seconds | Range in seconds | Median maximum RSS in MiB | Median Vue bundle time in ms |
| --- | ---: | ---: | ---: | ---: |
| A. VitePress 2.0.0-alpha.21 | 24.179 | 24.102–27.993 | 1,800 | — |
| B. Vite and official Vue plugin | 3.958 | 3.607–4.784 | 440 | 1,002 |
| C. Vite and Vize | 3.493 | 3.164–3.709 | 380 | 484 |

All 21 builds succeeded. C reduced median build time by 85.6% relative to A. The server and browser bundle step took 51.7% less time in C than in B. That step includes Vite processing, CSS, and bundling. Maximum RSS is the child process usage reported by Linux `wait4`. The measurements describe a warm local workspace.

### Browser measurements

Chromium opened the installation guide in each dev server. Each series alternated the article title or the Windows tab label and waited for visible text. The sample includes seven edits per input with 600 ms between edits. A separate preview run measured server launch through the first visible tab control. Fresh browser contexts measured top-level script and CSS encoded body sizes on the selector, system requirements article, and first LIVE guide.

| Configuration | Median Markdown edit | Median Vue edit | First preview sample | Initial JS and CSS across the three pages |
| --- | ---: | ---: | ---: | ---: |
| A | 43 ms | 26 ms | 846 ms | 222,074–222,973 bytes |
| B | 271 ms | 26 ms | 489 ms | 155,653 bytes |
| C | 256 ms | 26 ms | 459 ms | 155,206 bytes |

The initial candidate rebuilt the entire inventory after every Markdown edit. Updating the changed article and refreshing navigation only when metadata changes brought C to a median of 110 ms across seven edits. Vue updates stayed at 26 ms. Markdown edits still take longer than A. The adoption target was met on build time. The demo built separately in 1.99 seconds on the candidate checkout. The preview and demo measurements are individual observations.
