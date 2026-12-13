# Separating search from the client bundle

On the TikTools corpus, the median build after editing one English FAQ fell from **6.637 s to 4.440 s** with the standalone search manifest. All seven pairs improved. An unchanged build took **0.713 s longer** at the median. Keep this setting optional. Prefer the ordinary incremental pipeline for frequent no-change builds or a host that cannot revalidate metadata.

| Full CLI run | Incremental build | With manifest | Faster pairs |
| --- | ---: | ---: | ---: |
| Cold | 15.301 s | 15.466 s | 5 of 7 |
| Unchanged | 3.275 s | 3.988 s | 2 of 7 |
| Edited page | 6.637 s | 4.440 s | 7 of 7 |

The [paired comparison](../bench/results/manifest/summary.json) uses two copies of `2e70516` with the same four workers, addon and incremental settings. Only the candidate enables `VIZEDOCS_MANIFEST=1`. The [input record](../bench/results/manifest/inputs.json) identifies the original app revision, renderer, runtime, CPU and page counts. We ran serial CLI builds on Linux x64 with Node 26.15.0, Vue 3.5.47, Vite 8.4.2, Vize 0.898.0 and TypeScript 7.1.0-beta. Cold runs cleared project caches. The OS file cache remained warm. The order alternated every round. All [42 timed runs](../bench/results/manifest/libraries.jsonl) are included, even the slow first control build. Times include output replacement. Stage timings overlap.

## What explains the difference

The edited article reused both Vite bundles and 480 of 481 server renders. Six of seven locale indexes were reused. The writer generated **6 files instead of 490** under its manifest. The stable metadata script, hash map, public files and post-build hooks are outside that count. The content cache fell from 181.0 to 171.6 MB. Unchanged builds still scan cached search records and emit standalone assets. This overhead limits the benefit to sites that make content edits.

The [HTML and index checks](../bench/results/manifest/parity.txt) matched both before and after the edit. They compare all 481 page data objects, seven decoded indexes, 482 routes, 5,537 headings and 34,621 links. See [configuration and cache policy](incremental-pipeline.md#separate-search-assets) before trying this on another site.

## Final packaging check

The first serializer double-escaped the JSON key quotes. Its extra 878,019 raw index bytes appear in the timed samples above. The follow-up uses single-quoted module strings with explicit escaping. A separate comparison at `8fa44c6` checks the final output sizes and behavior. It ran alongside other tests and is excluded from the timing sample. No speed estimate is attributed to the encoding change.

The [final inventory](../bench/results/manifest/final-bytes.json) shows 49,722,554 → 49,719,431 total raw bytes and 9,044,146 → 9,040,115 bytes summed over separately gzipped files. The seven raw search modules occupy 3,946,306 → 3,946,397 bytes. The small size difference does not justify enabling the feature by default. The [installed guide](../bench/results/manifest/install.json) used 379,473,342 regular-file bytes in its Linux x64 dependency tree.

Both [final snapshots](../bench/results/manifest/final-inputs.json) passed the [content checks](../bench/results/manifest/final-parity.txt). In [84 browser checks](../bench/results/manifest/detailed.jsonl), each mode completed 42 jumps, ranked 38 intended pages first, made a median 18 initial requests and fetched zero page modules for previews. The manifest added 361 median first-load bytes and 98 median search bytes. First-result p95 was 551 ms with the bundled index and 575 ms with the manifest. Browser checks ran alongside the compatibility suite, so use these timings only as diagnostics.
