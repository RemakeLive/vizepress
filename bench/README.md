# Local benchmarks

## Compare production site builds

The [build-only results](../specs/static-build.md) compare the stock package with this fork. Use Linux, the locked dependencies in this repository, and a local TikTools checkout with its installed docs dependencies. The first argument must name a new directory. Optional third and fourth arguments select the two Git revisions, defaulting to the respective HEADs. Commit renderer changes locally before measuring.

```sh
node bench/build-only.ts /tmp/vizedocs-build /path/to/local/Tiktok-Live-APPv3 36be5e5 e8ba20c
node bench/search.ts /tmp/vizedocs-build 1 vitepress,vize-docs checks.jsonl
```

The first command clones the local corpus, builds an archive of the selected fork, then runs seven alternating pairs with the original site config. It checks matching Vite and Vue versions, saves logs and the first output from each engine under `snapshots/`, writes `inputs.json`, `builds.jsonl` and `comparison.json`, and compares the generated sites. It stops on a failed build or a changed inventory. The optional second command uses Playwright Chromium to exercise each locale on loopback after timing. Inspect the reports in the scratch directory.

### Compare two fork revisions

Pass a fifth argument to compare the candidate against a previous fork commit. This mode installs each revision's locked dependencies from the local Bun cache. It preserves the same site configuration and checks index hashes, page metadata, routes, hydration modules and rendered content. Only the site CLI runs inside the timer.

```sh
node bench/build-only.ts /tmp/vizedocs-pair /path/to/local/Tiktok-Live-APPv3 36be5e5 HEAD 9152277
node bench/search.ts /tmp/vizedocs-pair 1 previous,vize-docs checks.jsonl
node bench/search.ts /tmp/vizedocs-pair 1 previous,vize-docs previews.jsonl --details
```

### Measure the five optional libraries

Use the same Linux checkout, locked caches, local browser and Rust prerequisites as the native tests. The addon comes from the current working tree. Build the matching Rust revision before running this comparison. Use a fresh directory with space for nine output snapshots. The script clones the app locally. No remote repository is needed.

```sh
npm run native:build
npm run bench:check
lab=/tmp/vizedocs-libraries
LIBRARY_CASES=cache,vize-docs,previous,workers,dictionary,search \
node bench/build-only.ts "$lab" /path/to/local/Tiktok-Live-APPv3 36be5e5 71ca4d8 3494779 --libraries
node bench/verify-libraries.ts "$lab"
node bench/library-bytes.ts "$lab"
node bench/search.ts "$lab" 7 previous,vize-docs compact.jsonl
node bench/search.ts "$lab" 7 previous,vize-docs detailed.jsonl --details
node bench/library-summary.ts "$lab" compact.jsonl detailed.jsonl
```

Each round runs six configurations serially. The runner reverses the order every other round and rotates the starting case every two rounds. The previous fork, cache plus graph and full combination also get an immediate warm rebuild and an edit to the same English FAQ. The edit appends a unique word, checks it appears in the rendered document, then restores the disposable source. The other cases isolate the worker pool, navigation dictionary and search encoding on cold builds. Set `LIBRARY_ROUNDS=1` for a smoke run. The summary requires the full 84 builds.

All builds record the child process wall time, process high-water RSS and instrumented phase timings. The timer includes process startup, staging, cache reads and writes, and output replacement. It excludes inventory checks and snapshot copies. Cache and output directories are cleared between configurations. The OS file cache stays warm. The profile intervals overlap. The summary compares timings within each phase and never adds overlapping spans.

The verifier compares page metadata and decoded search JSON, then compares HTML bytes or the rendered content when asset paths differ. The browser runs alternate the order by query and locale. The summary checks ranking, anchor navigation and page request counts. Search transfer uses gzip level 6 on loopback. The browser timer ends at the first visible result, before detailed previews finish loading. The report uses the nearest-rank 95th percentile.

## Native experiments

The [decision report](../specs/native-results.md) compares each experiment with single-pass TypeScript. The application and this repository have separate histories. All examples here use local files. No registry publishing, Pages deployment or CI job is involved.

### Run the experiments

Use the locked Bun dependencies, Node with built-in TypeScript support, Chromium from Playwright, and a Rust toolchain with the `wasm32-unknown-unknown` target. The root lockfile pins Pagefind as a development dependency for these experiments. The normal package does not depend on Pagefind or Cargo. Run from the repository root.

```sh
bun ci
rustup target add wasm32-unknown-unknown
npm run bench:native -- /tmp/vizedocs-run /path/to/local/Tiktok-Live-APPv3
```

Choose an unused directory on a volume with space for a Git clone, compiler caches and the site snapshots. The local checkout must contain commit `8c61921e529b99ece38fdf3d0b2dabea3e639489`. The runner checks it out in a new sparse clone, never writes to the supplied checkout, and links its temporary `vitepress` installation to the renderer under test. The baseline comes from `git archive 172891561ee9de86b01ba978bcff84af08f0e8a9` plus [instrumentation](baseline.patch). Use an idle workstation. The full run takes over an hour.

[The suite](suite.ts) documents the exact order. After interruption, resume only the incomplete stages. For example, `node bench/run.ts /tmp/vizedocs-run native 1 7` skips complete cold/warm pairs. Preserve incomplete attempts separately before restarting a pair. Search trials append to the specified output file. Use a fresh name for a diagnostic run. Run `node bench/report.ts /tmp/vizedocs-run` to validate sample counts and regenerate the summary. You can also run it against [the saved data](results). Scratch logs, the temporary clone and generated static sites stay outside the source tree.

For the optional Windows size check, install the Rust x86_64-pc-windows-gnu target and a MinGW cross-linker. Run `node bench/packages.ts /tmp/vizedocs-run --windows-gnu`. It builds the CLI and measures the addon only when `LIBNODE_PATH` points to a directory containing the target's `libnode.dll`. The script also measures the local package with lifecycle scripts disabled. These are artifact sizes, independent of what a browser downloads.

The optional Node addon is a local development and benchmark artifact excluded from the npm archive. Use `npm run native:build` to build it with the `addon` profile and copy it to `target/release/docs.node`. This profile enables unwinding so the N-API wrappers can turn a Rust panic into a JavaScript exception. The Markdown host retries failed batches with the TypeScript renderer. Other callers receive the exception. The CLI and WASM keep their abort profiles.

## Try a backend on another site

```sh
npm run test:native
VIZEDOCS_NATIVE=index \
VIZEDOCS_ADDON="$PWD/target/release/docs.node" \
VIZEDOCS_WASM="$PWD/target/wasm32-unknown-unknown/wasm/docs_query.wasm" \
VIZEDOCS_PROFILE=/tmp/showcase-profile.json \
node dist/cli.js build examples/showcase
node dist/cli.js preview examples/showcase
```

Use `markdown` for the parser only and `both` for the combined experiment. A missing or incompatible optional binding leaves the TypeScript path available. Indexing also needs the WASM artifact. Development keeps MiniSearch for incremental updates. To roll back, run `node dist/cli.js build examples/showcase` without these environment variables. Failed builds preserve the last successful output. The CLI and addon stay on the build machine.

## Boundaries

- [docs-markdown](../crates/docs-markdown/src/lib.rs) consumes one UTF-8 document. A successful result contains rendered HTML, scalar metadata, the body offset, links with line numbers, and headings with plain text. A rejected document goes to the site's configured Markdown renderer. Only simple paragraphs, inline emphasis, code, restricted links, lists and explicitly identified plain headings qualify. Includes, raw Vue, interpolations, custom Markdown transformations, math, fences, complex YAML, local Markdown overrides and relative bases stay on the compatibility path. The host applies heading links, URL rules, page data, SFC generation and the shared section splitter. The prototype retains the shared splitter so custom search policy sees the same HTML.
- We first inspected [Ox Content](https://ox-content.dev/getting-started/) 3.15.0, specifically its parser and HTML renderer. Its AST and heading-link rendering would need adaptation for this small eligibility set. Pulldown-cmark supplies offset events and heading attributes without passing a tree through N-API. This choice says nothing about comparative parser speed.
- [docs-index](../crates/docs-index/src/lib.rs) accepts an array of `{locale, route, anchor, title, titles, text}` records. Routes are site-relative, anchors omit the hash, and `titles` contains ancestor labels. Sorting by locale, route and anchor makes record order irrelevant. Each file starts with `VDI` and version byte 2, followed by a postcard payload with locale, sections, and delta-encoded postings. Unsupported versions and invalid postings fail to load. Increment the version when changing the schema or tokenizer.
- The query engine combines Latin accent folding, CJK unigrams and bigrams, prefix expansion and field weighting. It returns at most 16 hits, 128 Unicode scalars per excerpt, and UTF-16 highlight offsets. Vue escapes each fragment. Version 2 retains the full plain section and selects a window around a match. Version 1 indexes still load with prefix-only excerpts. Ship the updated WASM before rebuilding indexes. This engine does not implement arbitrary MiniSearch callbacks, its fuzzy ranking or dictionary segmentation.
- [docs-node](../crates/docs-node/src/lib.rs) batches documents and indexes an entire manifest. [docs-cli](../crates/docs-cli/src/main.rs) accepts that manifest on stdin and an output directory as its only argument. Run it once per site. [docs-query](../crates/docs-query/src/lib.rs) exposes the same Rust query code through a small memory ABI. Its loader is reached through the search dialog's locale import. [Pagefind](https://pagefind.app/docs/api/) uses the same records and the same search dialog in a disposable copy of the control output.

## Search compatibility

Ordinary local search reuses the rendered page. Existing `_render(source, env, md)` callbacks keep their independent render. To explicitly reuse output, supply `_rendered(html, frontmatter, source)`. Return a string for indexing, an empty string to exclude the page or `undefined` for the existing callback. The [fixture adapter](prepare.ts) keeps the synchronous custom render for includes, snippets and fenced code. The same adapter is present in every run. The historical renderer ignores the new option.

The client build collects transformed pages, including cache hits, before serializing locale chunks. A missing transformed page fails the build. The server bundle skips the duplicate scan. In development the index tracks section IDs and included files per page, discards the previous records before replacement, and invalidates Vite's locale loader. Run `npm run build && npm run test:search` to test this path without Rust.

### Measure the incremental pipeline

Use an idle machine, a fresh scratch directory on the same volume, the locked dependencies and the local app revision below. Install Playwright Chromium and the native build prerequisites listed above. No live site or credentials are involved.

```sh
npm run build
npm run native:build
npm run bench:check
lab=/tmp/vizedocs-incremental
LIBRARY_CASES=previous,vize-docs \
  node bench/build-only.ts "$lab" /path/to/local/Tiktok-Live-APPv3 36be5e5 977211f d9637fb --libraries --pipeline
node bench/verify-libraries.ts "$lab" --pipeline
node bench/library-bytes.ts "$lab" --pipeline > "$lab/bytes.json"
node bench/search.ts "$lab" 7 previous,vize-docs detailed.jsonl --details
node bench/library-summary.ts "$lab" --pipeline detailed.jsonl > "$lab/summary.json"
node bench/scale.ts "$lab/scale"
```

The two modes use the same four SSR workers, persistent cache version and local addon. The candidate enables the static article split, compiler cache, bundle reuse and manifest writer. The app config stays unchanged, so the comparison excludes media conversion and intent prefetch. Each of seven rounds runs clean, unchanged and edited builds for both modes, swapping their order each round. The CLI timer includes process startup and output replacement. The OS file cache remains warm. Stage durations can overlap. The summary checks all 42 trials and the full browser sample. Recompute it from [the saved data](results/pipeline) with `node bench/library-summary.ts bench/results/pipeline --pipeline detailed.jsonl`.

The scale command generates separate single-language sites of 1,000, 5,000 and 10,000 small articles. Pass sizes after the output directory to override these defaults. Each size gets a single cold, warm and one-page edit sequence. The runner checks HTML counts, edited content and reuse counters. Treat these as capacity checks, independent of decisions on the real corpus.

To measure the regular-file bytes of the offline guide consumer with Vue and Node types, run `DOCS_INSTALL_REPORT="$lab/install.json" npm run test:pack`. The test checks that image and SVG tools stay out of the default dependency tree. Run `node bench/packages.ts "$lab"` after rebuilding the package and native artifacts to record archive and optional binary sizes separately.

### Compare separate search assets

Use two copies of the same renderer revision in an unused scratch directory. Prepare the addon as described above and keep the machine idle during timing.

```sh
lab=/tmp/vizedocs-search-manifest
LIBRARY_CASES=previous,vize-docs \
  node bench/build-only.ts "$lab" /path/to/local/Tiktok-Live-APPv3 36be5e5 2e70516 2e70516 --libraries --pipeline --manifest
node bench/verify-libraries.ts "$lab" --pipeline
node bench/library-summary.ts "$lab" --pipeline --manifest
```

For the follow-up file sizes, change the directory, use `8fa44c6` for both renderer arguments and add `LIBRARY_ROUNDS=1` to the build command. Run the parity check, then `node bench/library-bytes.ts "$lab" --pipeline` and `node bench/search.ts "$lab" 7 previous,vize-docs detailed.jsonl --details`. The summary requires seven paired rounds. The [report](../specs/manifest-results.md) distinguishes the measured builds from the packaging check.

Recheck the [saved data](results/manifest) with `node bench/library-summary.ts bench/results/manifest --pipeline --manifest detailed.jsonl`. The summary combines the original build timing sample with browser checks on the final packaging revision. The two input files identify their respective commits.
