# Five optional build libraries on TikTools

**Four SSR workers reduced the median clean build from 19.041 s to 15.205 s.** For repeated builds, cache plus graph was the fastest measured configuration. Its median warm build took 7.409 s and a rebuild after one Markdown edit took 8.004 s. Enabling all five produced the smallest site, with higher peak memory on clean builds.

## Which options to use

| Scenario | Recommendation | Tradeoff |
| --- | --- | --- |
| Clean builds | Try `VIZEDOCS_WORKERS=4` with a stateless theme | 20.1% less time, about 317 MiB more peak RSS |
| Repeated production builds | Use `VIZEDOCS_CACHE` with a versioned key and stable inputs | 60.6% less warm build time, about 151 MB of local cache and a 3.3% higher cold median |
| Limited storage on the static host | Try `VIZEDOCS_STATIC=dictionary` | Saves 5.58 MB of raw page modules and adds string expansion on navigation |
| Already compressed HTTP delivery | Keep the ordinary MiniSearch loader | The gzip envelope saves space on disk but adds decoding work |
| Mixed workloads | Measure the relevant combination on your own corpus | All five together saved 8.3% cold and 59.0% warm. Their clean-build gain fell short of the 15% threshold |

Only workers alone cleared the 15% clean-build threshold. They were faster in six of seven pairs. They stay opt-in because of memory use and the possibility of process-local state in custom themes. The cache remains opt-in because it relies on deterministic inputs. Every option can be disabled independently. See [usage and limitations](build-libraries.md).

## Build measurements

Each row summarizes seven samples. RSS is the median peak for the CLI including worker threads. Times include the full production build in a new process, even for the edit case.

| Configuration | Median seconds | Range | Peak KiB | Faster pairs |
| --- | ---: | ---: | ---: | ---: |
| Previous cold | 19.041 | 17.945–28.076 | 1,235,240 | — |
| Cache and graph cold | 19.667 | 16.608–22.876 | 1,501,556 | 4 |
| Workers cold | 15.205 | 14.187–20.831 | 1,559,872 | 6 |
| Static dictionary cold | 18.477 | 17.147–27.446 | 1,297,520 | 4 |
| Compact search cold | 18.204 | 15.860–29.856 | 1,263,256 | 5 |
| All five cold | 17.469 | 14.867–23.061 | 1,858,620 | 6 |
| Previous warm | 18.803 | 17.214–28.472 | 1,262,236 | — |
| Cache and graph warm | 7.409 | 6.284–10.755 | 1,177,616 | 7 |
| All five warm | 7.702 | 7.046–10.444 | 1,142,768 | 7 |
| Previous edit | 20.111 | 17.098–26.215 | 1,224,712 | — |
| Cache and graph edit | 8.004 | 7.129–9.503 | 1,247,344 | 7 |
| All five edit | 9.154 | 7.548–11.301 | 1,181,916 | 7 |

All 84 trials completed without exclusions. On every warm cache run, 481 Markdown results, prepared templates, search record sets and SSR results were reused. The edit invalidated one page and one locale. The other 480 page results and six index files were reused. Both Vite bundles still ran. No measured worker trial fell back to main-thread rendering. The single-page production rebuild remains above one second.

## Conditions and verification

The [pinned inputs](../bench/results/libraries/inputs.json) were the previous fork at `3494779`, candidate `71ca4d8` and TikTools at `36be5e5`. The disposable corpus had 80 pages in each of six languages plus the root selector and generated 404. The original configuration retained the custom search renderer and tokenizer. The test ran locally on 13 December 2026 on Linux x64, AMD BC-250, 12 logical CPUs and about 14.8 GiB visible RAM. The toolchain used Node 26.15.0, npm 12.2.3, Bun 1.4.4, Rust 1.100.1, TypeScript 7.1.0-beta, Vue 3.5.47, Vite 8.4.2 and Vize 0.898.0. Both renderer archives used locked offline Bun installs. The local Linux addon occupied 1,431,744 bytes outside the site. Other platforms were not measured.

The [verification log](../bench/results/libraries/parity.log) covers each isolated cold output and both cached edit variants. All matched the corresponding previous output on 481 page metadata records, seven decoded locale indexes, 482 HTML routes, 5,537 headings, 34,621 links, article text and preformatted code. An early unmeasured prototype tried to transfer Vue's full SSR context and fell back. The final worker transfers HTML, icons and teleports only. The fixture test also exercises unavailable workers, missing native bindings, nested includes, renamed and deleted pages, configuration changes, failed builds, exported Markdown and client-side navigation.

Follow the [reproduction steps](../bench/README.md#measure-the-five-optional-libraries). See [raw measurements](../bench/results/libraries/libraries.jsonl) and [archive checksums](../bench/results/libraries/SHA256SUMS). The order rotates on a shared machine with warm OS caches. The wide cold ranges make small differences inconclusive.

## Published bytes and browser delivery

| Files | Previous raw bytes | All five raw bytes | Previous gzip bytes | All five gzip bytes |
| --- | ---: | ---: | ---: | ---: |
| Navigation modules | 13,562,360 | 7,978,727 | 2,145,942 | 2,071,346 |
| Search index modules | 3,946,306 | 1,063,981 | 795,198 | 801,540 |
| All 1,968 files | 49,776,429 | 41,311,570 | 9,097,582 | 9,029,284 |

The [site totals](../bench/results/libraries/bytes.json) sum every file separately compressed with gzip level 6. Readers normally request only a subset. The static dictionary alone produced 44,192,826 raw bytes and 9,021,785 gzip bytes. Combining the experiments saved 17.0% raw and 0.75% compressed compared with the baseline.

| Browser measure | Previous | All five |
| --- | ---: | ---: |
| Median initial response bytes | 318,263 | 318,526 |
| Initial requests | 18 | 18 |
| Median compact search bytes | 107,523 | 109,227 |
| Median detailed search bytes | 130,446 | 132,398 |
| Compact p95 to first visible result | 424 ms | 463 ms |
| Detailed p95 to first visible result | 447 ms | 445 ms |

The browser used Chromium on loopback. Each view had 42 paired observations from seven localized queries across six languages. The expected anchor ranked first for 38 of 42 queries on both revisions in each view. The top result and expected rank matched the control for every query. All anchor jumps succeeded. Previews downloaded no page modules. The tests exercised the inline Vue example and excluded the separate iframe application. The timing ends at the first result. The detailed transfer measurement includes the subsequent preview downloads. The compressed loader missed the browser adoption gate. See [compact requests](../bench/results/libraries/compact.jsonl), [detailed requests](../bench/results/libraries/detailed.jsonl) and [computed summary](../bench/results/libraries/summary.json).
