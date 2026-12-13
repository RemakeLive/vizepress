# Incremental pipeline results

Against the previous single-pass TypeScript renderer with the same disk cache and four SSR workers, the new build reduced the median unchanged rebuild by **60.5%**, the one-page edit by **39.4%** and the cold build by **13.8%**. All three cases were faster in seven out of seven pairs. Keep the pipeline opt-in for repeat builds. The cold result falls short of the 15% adoption threshold.

| CLI build | Previous median | Candidate median | Candidate range | Median peak RSS, previous → candidate |
| --- | ---: | ---: | ---: | ---: |
| Cold | 16.875 s | 14.546 s | 13.952–15.531 s | 1,783 → 1,759 MiB |
| Unchanged | 8.290 s | 3.276 s | 2.559–3.595 s | 1,142 → 742 MiB |
| Edit one English FAQ | 8.829 s | 5.349 s | 4.525–7.551 s | 1,204 → 1,153 MiB |

## What changed

- Keep the static article split and separate client and server checkpoints available together. The new build emitted 252 of 481 articles directly (52.4%). The other 229 still went through Vize. Cold Markdown component transforms fell from 962 to 458. Shiki and the site-specific search renderer stayed active.
- On every unchanged run, both bundles and 481 server renders were reused. The output writer verified 1,953 cloned or copied files. The median cache grew from 151.04 MB to 180.96 MB. Allow space for a complete staging tree as well.
- The FAQ edit reused the server bundle, 480 Markdown renders, 480 search records at page granularity, six of seven locale indexes, 229 compiled client modules and 480 server renders. The client step still took a median 1.872 s. Updating the shared asset map caused the writer to generate 490 files. The next experiment should isolate the changed search chunk and measure the cost of versioning the asset map independently.
- Keep the original compiler for interactive pages and the normal build as the fallback. The measured configuration combines four options. It cannot establish the savings of any single option. The Markdown prepass moved work outside the client build interval. Timings overlap and do not add up to CLI time.
- Use media conversion and intent prefetch selectively. Neither was enabled in the TikTools config. File variants and compression can increase raw output. No published-site or browser speedup is attributed to these options.

## Method

The [inputs](../bench/results/pipeline/inputs.json) pin TikTools `36be5e5`, the cached fork `d9637fb` and the candidate `977211f`. Both used their locked dependencies in disposable local directories and the same optional local addon. The original configuration built 80 pages per locale in English, Spanish, French, Portuguese, Japanese and Chinese, plus a root selector and a generated 404. Seven paired rounds alternated the order of the renderers. No trials were discarded from the [42 successful builds](../bench/results/pipeline/libraries.jsonl).

Measurements ran on Linux x64, AMD BC-250, on 13 December 2026 with Node 26.15.0, npm 12.2.3, Bun 1.4.4, Rust 1.100.1, TypeScript 7.1.0-beta, Vite 8.4.2, Vue 3.5.47 and Vize 0.898.0. Wall time includes CLI startup, cache I/O, staging and output replacement. Cold means cleared build outputs and project caches. The OS file cache remained warm. Inventory and browser checks ran outside the timer. See the [reproduction commands](../bench/README.md#measure-the-incremental-pipeline) and [usage guide](incremental-pipeline.md).

## Capacity check

| Small synthetic articles | Cold | Unchanged | Edit |
| ---: | ---: | ---: | ---: |
| 1,000 | 4.606 s | 1.816 s | 2.453 s |
| 5,000 | 10.369 s | 4.441 s | 6.222 s |
| 10,000 | 18.274 s | 7.530 s | 11.900 s |

The [nine diagnostic runs](../bench/results/pipeline/scale.jsonl) cover a single sequence per size with local search and simple static pages. The runner verified the expected HTML count and the edit at each size. These runs establish capacity only. They lack the custom components and translation workload of the decision corpus. Two early harness probes exposed a fixture called `404.md` and a check expecting search record reads even when reuse bypassed the entire search build. The final harness uses distinct article names and checks bundle hits on unchanged builds.

## Output and browser checks

The [file inventory](../bench/results/pipeline/bytes.json) shows 49,776,429 → 49,722,528 raw bytes in 1,968 files. The sum of separate gzip streams fell from 9,097,657 to 9,041,680 bytes. Search indexes remained at 3,946,306 raw bytes. The 35 MB raw site target remains open.

The [Chromium results](../bench/results/pipeline/detailed.jsonl) cover seven queries per locale for each build over local HTTP with detailed search previews. Both builds made a median 18 initial requests. First-load transfer increased from 318,259 to 319,180 bytes. Median search transfer changed from 130,445 to 130,444 bytes. First-result p95 was 435 ms for the control and 453 ms for the candidate. These runs do not justify a browser performance claim. Keep MiniSearch and the existing prefetch default.

All 42 expected jumps per build succeeded. The intended page ranked first 38 times in each build. Every query preserved the control's top hit and expected page rank. No preview downloaded a page module. Both the initial and edited [parity comparisons](../bench/results/pipeline/parity.txt) matched all 481 page data objects, seven decoded indexes, 482 HTML routes, 5,537 headings and 34,621 links, including localized navigation. The HTML checks include prose, metadata and code fences.

The local integration fixture exercises a changed include and Markdown export, a Vue component change, a style-only edit, a renamed and deleted page, an intentionally broken build with previous output preserved, and navigation after hydration. A separate media run checks selected AVIF/WebP images, a WOFF2 subset, SVG cleanup, shared files and compressed sidecars. Chromium, Firefox and WebKit passed the showcase keyboard, accessibility and hydration checks.

## Package and follow-up checks

A follow-up at `92146b7` added checked batch lookups, fixed declaration import extensions and extended the test suite. A fresh three-build smoke sequence at that revision produced byte-identical candidate snapshot directories before and after the edit, verified with `diff -qr`. This smoke sequence ran alongside tests and is excluded from the timed comparison.

The [Linux x64 archive](../bench/results/pipeline/package-sizes.json) occupied 1,125,819 bytes packed and 1,912,558 bytes unpacked. The optional addon was 2,567,104 bytes outside the archive. The [offline guide consumer](../bench/results/pipeline/install.json) had 379,445,827 regular-file bytes in its dependency tree, including Vue and Node types. This misses the 250 MB target. Other platforms were unmeasured. The 10 s cold, 3 s warm and 1 s edit goals also remain open. Median peak RSS stayed below 1,200 MiB for warm and edited builds only.
