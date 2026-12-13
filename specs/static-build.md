# TikTools production builds

**Keep the static Markdown optimization.** The default TypeScript and Vize build took **18.159 s** at the median, compared with **24.340 s** for VitePress 2.0.0-alpha.21. It finished sooner and used less peak memory in all seven pairs. This saves 6.181 s per clean build on the test machine.

| Measure | VitePress | Vize Docs `e8ba20c` | Reduction |
| --- | ---: | ---: | ---: |
| Median elapsed time | 24.340 s | 18.159 s | 25.4% |
| Range | 23.776–25.325 s | 17.118–18.694 s | |
| Median peak RSS | 1,881.5 MiB | 1,265.8 MiB | 32.7% |
| Published site | 51,336,937 B | 47,875,251 B | 6.7% |
| Hydration modules | 642,264 B | 552,158 B | 14.0% |
| Identical full and hydration module pairs | 13 | 0 | 13 pairs |
| Local search indexes | 3,946,306 B | 3,946,306 B | 0% |

The [earlier comparison](../bench/results/build-only/before.jsonl) recorded 35.368 s, 2,529.2 MiB and 61,461,287 B for the single-pass fork at `4c97e04`. All 481 hydration modules duplicated the full files, adding 13,850,372 bytes. The stock median was 25.195 s in that session. The percentages above use only the [fresh paired trials](../bench/results/build-only/after.jsonl). All 14 timed builds succeeded without exclusions.

## What changed

The earlier fork emitted a second complete page module for every Markdown entry. Its build looked for Vue compiler output that Vize did not generate. The repeated parsing of large components, source map generation and copying strings for each media edit also contributed to the slow build.

The new production path groups static Markdown elements using Vue's template parser. Vize still compiles components, directives and asset bindings. An exact source digest lets the server build reuse the prepared page and keeps text changes visible to the chunk hash. The full module includes the HTML for navigation. On the first load Vue adopts the existing server-rendered nodes, so the hydration module can leave that text out. Pages with no removable content use their full module directly. Development, source maps, nonstandard wrappers and custom compiler settings retain the normal compilation path.

The build now looks up emitted files by path and applies media edits in one pass. These changes were measured together. The optional Rust and WASM prototypes were disabled throughout.

## Scope and controls

- The site was a disposable, clean copy of TikTools `36be5e576a652273aa532167cc7ba47bf9c75dd8`. It had 80 pages each in English, Spanish, French, Portuguese, Japanese and Chinese, plus the root page. Its original config, MiniSearch tokenizer, custom search render, fonts, theme and deployment base were unchanged.
- On 13 December 2026, the test ran under Linux x64 on an AMD BC-250 with 12 logical CPUs and 14.8 GiB of visible RAM. Node was 26.15.0, TypeScript 7.1.0-beta, Vue 3.5.47, Vite 8.4.2 and Vize 0.898.0. Both packages used the installed local dependencies.
- Each pair ran both CLIs serially, switching the first engine each round. Each trial used a new process and temporary directory and cleared the site output, VitePress cache, temporary SSR output and Vize disk cache. OS file caches were left warm. The timer covered the CLI process for `vitepress build .` in `docs/`. Preparing packages, checking output and browser tests were outside that interval.
- Peak memory is the median of the Node process high-water marks sampled from Linux `/proc` every 150 ms. It excludes separate child processes. Output size counts all uncompressed files in `dist/docs`. These measurements cover clean production builds on this machine only.

## Correctness and remaining limits

The 482 HTML paths, 481 serialized page data records, 5,537 article headings, 34,621 links, localized metadata, normalized article text, exact preformatted text and seven search index hashes matched. All 474 hydration files were smaller than their corresponding full modules. The other seven pages used a single module. Every page preload resolved and no internal placeholders remained.

Chromium verified localized navigation, search, anchor jumps and an inline Vue button in both builds across all six locales. The first browser probe assumed the option itself was a link and stopped on the VitePress markup. After the selector was corrected to support a nested link, all 12 checks passed. A separate navigation check on the fork restored all 969 code blocks in each localized control API article after navigating away and back. The standalone demo application inside the iframe was outside this docs-only test.

Both builds still report Vite's 500 kB warning for the six full control API modules and the French, Japanese and Chinese search indexes. The full modules support navigation and the indexes load on search. The optimization leaves the search format and warning threshold intact.

See the [reproduction commands](../bench/README.md#compare-production-site-builds), [inputs](../bench/results/build-only/inputs.json) and [output inventory](../bench/results/build-only/comparison.json).
