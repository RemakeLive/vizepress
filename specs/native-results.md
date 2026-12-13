# Native build and search results

Against single-pass TypeScript, **native Markdown took 4.7% longer cold and 3.1% longer warm**. Native indexing cut those medians by **2.0% and 8.9%**. Together they saved **3.6% and 5.2%**. No native build reached the 15% adoption threshold. Keep the single-pass control with MiniSearch as the default. Keep the Rust backends opt-in.

## End-to-end builds

Each group used seven alternating rounds on the same machine. Each row covers seven cold builds and seven immediate warm rebuilds. Compare medians with the control in that group. The last column shows cold and warm median peak RSS of the build process in MiB. Times include process startup and staged output replacement.

| Group | Backend | Cold seconds | Warm seconds | Raw site bytes | Peak MiB |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | Original fork | 37.860 | 39.388 | 61,450,064 | 2,498 / 2,514 |
| 1 | Single-pass TS | 34.894 | 33.355 | 61,450,064 | 2,592 / 2,533 |
| 2 | Single-pass TS | 33.124 | 33.886 | 61,450,662 | 2,383 / 2,566 |
| 2 | Native Markdown | 34.673 | 34.947 | 61,450,662 | 2,583 / 2,562 |
| 2 | Native index | 32.477 | 30.857 | 59,403,593 | 2,510 / 2,441 |
| 3 | Single-pass TS | 33.812 | 33.753 | 61,450,662 | 2,493 / 2,527 |
| 3 | Both native | 32.606 | 31.991 | 59,403,593 | 2,455 / 2,383 |
| 3 | TS without fonts | 34.013 | 34.208 | 60,506,874 | 2,545 / 2,523 |

Single-pass TS won all 14 comparisons with the original. Its cold and warm medians fell 7.8% and 15.3%. The later controls include the experimental query loader and timing hook. The index won six of seven pairs in each state. Its cold paired changes ranged from −22.9% to +3.3%, with a median of −4.4%. Its cold median gain of 647 ms was below the control's 1,523 ms median absolute deviation. The combined backend won five cold and six warm pairs. See [all samples](../bench/results/builds.jsonl) and [paired changes and variance](../bench/results/summary.json).

### Where the time went

Cold medians in seconds. The four stage columns are sequential. Smaller activities below the table overlap within those stages. Never sum activity timers to estimate elapsed time.

| Backend | Client bundle | Server bundle | SSR and output | Post-build |
| --- | ---: | ---: | ---: | ---: |
| Original | 19.11 | 12.32 | 5.07 | 0.16 |
| Group 1 TS | 19.99 | 8.37 | 5.05 | 0.16 |
| Group 2 TS | 18.69 | 7.90 | 5.10 | 0.18 |
| Markdown | 19.78 | 8.55 | 5.03 | 0.19 |
| Index | 17.67 | 8.73 | 5.00 | 0.15 |

In group 2 TS, the interval unions were 10.16 s for Markdown, 3.06 s for Shiki, 16.77 s for Vize's 962 page transforms, 2.88 s for section extraction and indexing, 0.46 s for custom renders, 4.23 s for SSR and 3.80 s for HTML writes. The Rust index case used 1.55 s for extraction and 0.35 s for the native call. The bundles still dominate the build.

The original searched twice, once per bundle. TS shared all 481 rendered pages, reused 481 cache hits and indexed once. The site-specific synchronous search hook ran 360 times for selected syntax instead of 962. Reusing highlighted HTML for those pages could change the index. Rust Markdown handled 54 pages (11.2%) and fell back on 427. All 54 matched the [differential checks](../bench/results/differential.json). The [implementation notes](../bench/README.md) cover the Ox Content evaluation, parser choice and unsupported cases.

## Browser search and fonts

Each candidate ran 42 cold Chromium contexts. The [seven queries per language](../bench/queries.ts) target known headings and include accents and multi-character Japanese and Chinese phrases. Each query used a new context, loopback HTTP with gzip level 6, a 1440 × 900 viewport, and one active locale. The Playwright clock starts at the search shortcut and ends at the first visible result. The second p95 starts after entering the query. Both include UI debounce. Ranking counts use the expected anchor. Every run produced results and the selected link scrolled to a visible heading.

| Engine | First load bytes / requests | Search bytes / requests | p95 open / typed | Top 1 / top 5 |
| --- | ---: | ---: | ---: | ---: |
| MiniSearch | 320,600 / 18 | 123,183 / 2 | 417 / 362 ms | 38 / 42 |
| Native WASM | 321,115 / 18 | 200,782 / 4 | 286 / 233 ms | 40 / 42 |
| Pagefind | 320,600 / 18 | 155,257 / 22 | 337 / 275 ms | 23 / 37 |
| MiniSearch without fonts | 245,656 / 17 | 123,183 / 2 | 407 / 362 ms | 38 / 42 |

**Keep MiniSearch.** WASM saved 131 ms at p95 but raised median search transfer by 63%. It cut the raw site by 2,047,069 bytes. Opening search fetched a single locale plus 95,661 compressed bytes of WASM, a 22,031-byte dialog chunk and a small locale loader. The initial shared bundle also grew slightly. No first page requested an index or WASM. Pagefind's mean transfer was slightly smaller than MiniSearch's (152,078 vs 154,334 bytes), but its median, request count and ranking were worse. Its Japanese and Chinese transfers merit further study.

Median initialization was 29.25 / 19.95 / 12.10 ms respectively. Timing starts after importing the locale module and includes any further asset loading by the initializer. Median Node gzip decoding of the captured search bodies was 1.07 / 1.67 / 0.48 ms. This is a CPU proxy. Browser response decoding is already inside the observed latency. [Raw requests, outcomes and per-file bytes](../bench/results/search.jsonl) include all seven variants.

**Keep fonts as a separate site choice.** Removing bundled fonts saved 943,788 raw bytes, approximately 74,945 compressed first-load bytes and one request. There was no consistent build benefit. Typography changes need separate visual review.

## Development and delivery

| Edit case | Visible median | Searchable median | Refreshed within 3 s |
| --- | ---: | ---: | ---: |
| Original | 38.9 ms | Timed out | 0/7 |
| TS | 51.1 ms | 447.8 ms | 7/7 |
| Markdown | 55.5 ms | 454.2 ms | 7/7 |
| Index | 57.4 ms | 454.3 ms | 7/7 |
| Both | 56.2 ms | 453.8 ms | 7/7 |

[One-page edits](../bench/results/edits.jsonl) changed the English requirements page and reopened a previously loaded search dialog. Development uses MiniSearch in every case. TS traded about 12 ms of edit latency and higher development RSS (887 vs 619 MiB) for fresh results. Vite warned about dependency preoptimization in the sparse clone, then optimized the imports on demand before the edits.

**Use N-API for experiments.** Seven alternating runs per runtime sent the same 2,452,995-byte manifest. The six binary files totaled 1,694,127 bytes with identical hashes for N-API and the CLI. Median N-API times including file writes were 343.79 ms on [Node](../bench/results/node-boundary.json) and 334.57 ms on [Bun](../bench/results/bun-boundary.json). String round trips cost 10.53 and 6.98 ms. The single-process CLI took 357.35 and 357.34 ms. The empty-process probes took 1.86 and 1.79 ms. Startup, exit and pipe overhead together were 6.64 and 9.62 ms. Keep the CLI out of the site and installer.

The final [package inventory](../bench/results/package-sizes.json) measures 1,102,975 archive bytes and 1,833,346 unpacked bytes before dependencies. The optional Linux x64 addon and CLI add 1,222,848 and 683,912 bytes separately. The Windows x64 GNU CLI cross-build measured 1,323,520 bytes. Windows execution was untested and its addon size is unknown because the host lacks `libnode.dll`. No other native targets were measured.

## Evidence and limits

- Starting fork `172891561ee9de86b01ba978bcff84af08f0e8a9`, disposable TikTools `8c61921e529b99ece38fdf3d0b2dabea3e639489`. The [environment](../bench/results/environment.json) records the config and corpus hashes, AMD BC-250, Linux x64, 12 logical CPUs, Node 26.15.0, TypeScript 7.1.0-beta, Vite 8.4.2, Vue 3.5.47, Vize 0.898.0, Rust 1.100.1 and Chromium 159. See the [reproduction guide](../bench/README.md).
- Every build ran in a fresh Node process. Cold runs removed project Vize and Vite caches and the previous site. Warm runs retained them. The OS cache and dependencies stayed warm. Timings exclude installation, compiling the libraries and snapshot copying. The TS and native trials wrote a diagnostic manifest. Peak RSS excludes child processes. The native combination ran only after both isolated series.
- [Parity](../bench/results/parity.json) covered all 481 page data objects, 482 routes including 404, 9,089 headings, 34,621 links and 6,342 preformatted blocks. The SSR comparison ignores scoped CSS IDs. The corpus has 80 pages per language and one excluded root selector. The [index digests](../bench/results/digests.jsonl) produced one stable set per format. A separate [export check](../bench/results/exports.json) matched all 480 public Markdown files, the LLM index and JSON feed. Browser checks exercised navigation, hydration and the inline Vue counter. The standalone demo iframe app was outside the fixture.
- All 112 timed builds, 35 edits and 294 browser trials are retained. The seven stale original searches count as failures. No slow samples were trimmed. Development checks found stale include and reopened-dialog results before measurement. The final client also renders native title fragments as text. A lint cleanup changed the WASM binary from 200,128 to 200,134 bytes after measurement. The timing tables describe the recorded builds.
- Final validation passed strict TypeScript, 101 Vue component checks, 12 local tests, five Rust tests, Clippy, the five packed examples, and keyboard, accessibility and hydration checks for the default and native showcase. The compatibility suites passed 753 cases with 11 skipped. After the client and lint changes a fresh clone reproduced the export digest. [Six follow-up browser checks](../bench/results/smoke-final.jsonl) verified the final combined build separately from the timed trials. Search transfer in those checks was 106–107 bytes higher than the recorded combination.
