# VizePress technical documentation

For a working site, [start with the showcase](../README.md#run-the-showcase), [configure your project](../CONFIGURATION.md) or [try an existing site](../MIGRATION.md). This index covers implementation decisions, test evidence and remaining release work.

## Project boundaries

- [Implementation and adoption plan](../PLAN.md) describes the compiler, renderer, package and adoption sequence.
- [Roadmap](../ROADMAP.md) separates local verification from npm release and future consumer work.
- [Contributor instructions](../AGENTS.md) cover TypeScript, source ownership and local testing.

## Specifications

| Document | Use it to |
| --- | --- |
| [SPEC-001 · Compatibility and migration](001-migracion-del-sitio.md) | Plan a trial, compare HTML and browser behavior, and review known differences from 1.x. |
| [SPEC-002 · Type safety and performance](002-vize-rendimiento.md) | Reproduce the toolchain, set a comparison baseline and collect paired measurements. |
| [SPEC-003 · Markdown and public exports](003-markdown-llms.md) | Define which pages, assets and source downloads belong in a public build. |

## Performance guides

Choose the guide that matches your workload. Keep private caches per checkout, reserve an output directory and compare the resulting site with an ordinary build before adopting an option.

| Goal | Implementation guide | Evidence |
| --- | --- | --- |
| Reuse unchanged bundles and static articles across builds | [Incremental pipeline](incremental-pipeline.md) | [Cold, warm, edit and capacity measurements](incremental-results.md) |
| Update local search independently after a text edit | [Cache requirements](incremental-pipeline.md#separate-search-assets) | [Manifest comparison](manifest-results.md) |
| Try persistent caching, dependency tracking, SSR workers, static block compression or compact search data | [Five build libraries](build-libraries.md) | [Individual and combined results](build-library-results.md) |
| Measure syntax highlighting and search previews | [Shiki and search settings](../CONFIGURATION.md#optional-features) | [Install, build and browser results](lean-search.md) |
| Compare the default build with the upstream renderer | [Production build protocol](../bench/README.md#compare-production-site-builds) | [Production comparison](static-build.md) |
| Evaluate alternative Markdown, indexing and query backends | [Native experiment commands](../bench/README.md) | [Rust, MiniSearch, WebAssembly and Pagefind results](native-results.md) |

## How to read the reports

Each report records its own source revisions, hardware, enabled options and control. Compare results **within the same experiment**. Build time, installed dependency bytes, generated site size and browser transfers measure different costs. A smaller dependency tree alone does not reduce a page download.

The [benchmark guide](../bench/README.md) includes commands and fixture requirements. The [raw results](../bench/results/) preserve the measurements behind each decision. Historical archive digests apply only to their identified revisions.
