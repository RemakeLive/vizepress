# Shiki cache, optional dependencies and local search

The median clean build changed from **23.531 s to 21.437 s** on TikTools. The updated fork finished faster in six of seven pairs, with an 8.9% lower median on this machine. The ranges overlap and the total includes all changes in this revision. The measurable gains are fewer highlighting calls, a smaller default install and a smaller search dialog.

| Metric | Previous fork | Updated fork |
| --- | ---: | ---: |
| Median clean build | 23.531 s | 21.437 s |
| Range | 19.480–30.157 s | 18.779–23.676 s |
| Median peak RSS | 1,288,264 KiB | 1,238,624 KiB |
| All site files | 47,875,251 B | 49,776,429 B |
| MiniSearch indexes | 3,946,306 B | 3,946,306 B |
| Search dialog, gzip | 21,939 B | 10,409 B |

All 14 [builds across seven pairs](../bench/results/lean-search/builds.jsonl) completed without exclusions. The first outputs agreed on 482 routes, 481 page metadata records, 5,537 article headings, 34,621 links, article text, preformatted text and all seven search index hashes. The 480 JSON files and seven manifests total 1,935,898 B. Including the smaller dialog and other changes, site size grew by 1,901,178 B.

## Method

The previous fork at `9152277` and updated fork at `2c4c4b8` used a disposable local clone of TikTools at `36be5e576a652273aa532167cc7ba47bf9c75dd8`. The corpus contained 80 pages each for English, Spanish, Portuguese, French, Japanese and Chinese, plus the root selector. The original search hook, tokenizer, theme, fonts and Vite settings stayed in place. No TikTools code changed.

On 13 December 2026, the Linux x64 test machine used an AMD BC-250, Node 26.15.0, TypeScript 7.1.0-beta, Vue 3.5.47, Vite 8.4.2, Vize 0.898.0 and Shiki 4.6.1. Both fork archives were prepared from their own lockfiles with Bun offline. Each trial timed the CLI process from launch through exit. It cleared the site output, project caches and temporary SSR directory, assigned a fresh temporary directory and left OS file caches intact. The two processes ran serially with alternating order. Peak RSS is the median of the CLI processes' high-water marks sampled every 150 ms.

A separate [profiled build](../bench/results/lean-search/profile.json) counted 811 actual highlighting calls and 6,095 hits on identical inputs. Each renderer has its own cache, isolating themes, aliases and highlighting settings. The key includes code, language and raw fence metadata. The earlier Shiki replay had shown little additional benefit from the web subset, which remains opt-in. The full bundle was used in every timed trial.

## Installation

In a separate [Linux x64 consumer](../bench/results/lean-search/install.json) with Vue 3.5.47, the total regular-file bytes in `node_modules` fell from 433,890,677 to 379,383,550. Both directories used their locked local cache and an offline npm install of the packed fork. This 54.5 MB difference includes transitive dependencies and depends on platform and dependency resolution. The default consumer omitted MathJax, DocSearch, mark.js and focus-trap. Separate packed consumers exercised math rendering and Algolia bundling. No live Algolia queries were issued.

## Compiler and Shiki experiments

Separate exploratory tests on the earlier fork used seven rounds per variant with reversed order on even rounds. In the [fence replay](../bench/results/lean-search/highlights.jsonl), all 6,906 calls produced the same combined HTML digest across all trials. Median time including setup was 3,173 ms uncached, 1,043 ms with a simple in-memory cache and 1,018 ms with the cache and web bundle plus Rust and PowerShell. The extra 25 ms does not justify reducing language coverage by default. The production implementation bounds the cache and skips custom transformers by default.

| Tool | Median compiler process | Median showcase build with that output |
| --- | ---: | ---: |
| TypeScript 6.0.3 | 4,688 ms | 2,513 ms |
| Native TypeScript 7.1 beta | 552 ms | 2,573 ms |
| TypeScript 7.1 emit only | 247 ms | — |
| Rolldown emit only | 364 ms | 2,613 ms |

The [compiler trials](../bench/results/lean-search/compiler.jsonl) used the source tree and build tsconfig. Both checked TypeScript runs produced 104 declarations. The two emit-only variants skipped checking and declarations. The Rolldown experiment used multiple entries with tree shaking disabled. The [showcase trials](../bench/results/lean-search/showcase.jsonl) timed the resulting CLI on the seven-page example. These short runs give no reason to replace the checked TypeScript 7.1 build. Vite continues to use Rolldown for the site.

## Search delivery

The dialog module fell from 64,522 to 30,487 raw bytes, or 21,939 to 10,409 bytes with gzip level 6. MiniSearch still searches the entire indexed text. Compact results need only the dialog and active locale index. Detailed results request a locale manifest and deduplicated JSON files for matching documents. Vue renders the text and marks around each match, with up to 180 characters of context plus ellipses. Setting `themeConfig.search.options.detailedView` to `false` omits the preview files.

An earlier prototype transferred the entire locale's preview text on the first detailed query. That increased English search transfer from 129,995 to 188,632 compressed bytes. This prompted the switch to per-document files.

The following figures are gzip response body bytes after opening search for one translated FAQ query per language in fresh Chromium contexts. Each check ran on loopback and excluded the separate iframe application. These are transfer checks. A single query per language cannot establish a latency distribution or predict savings on other queries.

| Locale | Compact before | Compact after | Detailed before | Detailed after | Page modules before | JSON files after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| English | 110,696 | 99,166 | 129,995 | 112,575 | 7 | 7 |
| Spanish | 116,521 | 104,991 | 134,714 | 117,936 | 5 | 5 |
| French | 127,476 | 115,946 | 134,274 | 122,009 | 2 | 2 |
| Portuguese | 119,051 | 107,521 | 124,010 | 112,351 | 2 | 2 |
| Japanese | 226,117 | 214,587 | 251,848 | 230,780 | 8 | 8 |
| Chinese | 226,802 | 215,272 | 251,715 | 230,769 | 8 | 8 |

All 24 checks returned the expected result first and navigated to its anchor. Initial page requests stayed at 18 per language. The updated dialog downloaded zero page modules. Detailed results required one additional request for the locale manifest alongside the JSON files. Compact results downloaded neither. These checks verified localized navigation and an inline Vue example.

See the [compact](../bench/results/lean-search/browser.jsonl) and [detailed](../bench/results/lean-search/detailed.jsonl) browser records, [build inputs](../bench/results/lean-search/inputs.json) and [output totals](../bench/results/lean-search/comparison.json). To repeat the comparison, follow the [two-revision instructions](../bench/README.md#compare-two-fork-revisions) with `2c4c4b8` in place of `HEAD`.
