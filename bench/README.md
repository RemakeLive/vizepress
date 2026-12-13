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

## Native experiments

The [decision report](../specs/native-results.md) compares each experiment with single-pass TypeScript. The application and this repository have separate histories. All examples here use local files. No registry publishing, Pages deployment or CI job is involved.

### Run the experiments

Use the locked Bun dependencies, Node with built-in TypeScript support, Chromium from Playwright, and a Rust toolchain with the `wasm32-unknown-unknown` target. Install the benchmark-only Pagefind dependency separately. The normal package does not depend on Pagefind or Cargo. Run from the repository root.

```sh
bun ci
(cd bench && bun ci --ignore-scripts)
rustup target add wasm32-unknown-unknown
npm run bench:native -- /tmp/vizedocs-run /path/to/local/Tiktok-Live-APPv3
```

Choose an unused directory on a volume with space for a Git clone, compiler caches and the site snapshots. The local checkout must contain commit `8c61921e529b99ece38fdf3d0b2dabea3e639489`. The runner checks it out in a new sparse clone, never writes to the supplied checkout, and links its temporary `vitepress` installation to the renderer under test. The baseline comes from `git archive 172891561ee9de86b01ba978bcff84af08f0e8a9` plus [instrumentation](baseline.patch). Use an idle workstation. The full run takes over an hour.

[The suite](suite.ts) documents the exact order. After interruption, resume only the incomplete stages. For example, `node bench/run.ts /tmp/vizedocs-run native 1 7` skips complete cold/warm pairs. Preserve incomplete attempts separately before restarting a pair. Search trials append to the specified output file. Use a fresh name for a diagnostic run. Run `node bench/report.ts /tmp/vizedocs-run` to validate sample counts and regenerate the summary. You can also run it against [the saved data](results). Scratch logs, the temporary clone and generated static sites stay outside the source tree.

For the optional Windows size check, install the Rust x86_64-pc-windows-gnu target and a MinGW cross-linker. Run `node bench/packages.ts /tmp/vizedocs-run --windows-gnu`. It builds the CLI and measures the addon only when `LIBNODE_PATH` points to a directory containing the target's `libnode.dll`. The script also measures the local package with lifecycle scripts disabled. These are artifact sizes, independent of what a browser downloads.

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
- [docs-index](../crates/docs-index/src/lib.rs) accepts an array of `{locale, route, anchor, title, titles, text}` records. Routes are site-relative, anchors omit the hash, and `titles` contains ancestor labels. Sorting by locale, route and anchor makes record order irrelevant. Each file starts with `VDI` and version byte 1, followed by a postcard payload with locale, sections, and delta-encoded postings. Unsupported versions and invalid postings fail to load. Increment the version when changing the schema or tokenizer.
- The query engine combines Latin accent folding, CJK unigrams and bigrams, prefix expansion and field weighting. It returns at most 16 hits, 128 Unicode scalars per excerpt, and UTF-16 highlight offsets. Vue escapes each fragment. A match after the prefix can have no visible excerpt highlight. This engine does not implement arbitrary MiniSearch callbacks, its fuzzy ranking or dictionary segmentation.
- [docs-node](../crates/docs-node/src/lib.rs) batches documents and indexes an entire manifest. [docs-cli](../crates/docs-cli/src/main.rs) accepts that manifest on stdin and an output directory as its only argument. Run it once per site. [docs-query](../crates/docs-query/src/lib.rs) exposes the same Rust query code through a small memory ABI. Its loader is reached through the search dialog's locale import. [Pagefind](https://pagefind.app/docs/api/) uses the same records and the same search dialog in a disposable copy of the control output.

## Search compatibility

Ordinary local search reuses the rendered page. Existing `_render(source, env, md)` callbacks keep their independent render. To explicitly reuse output, supply `_rendered(html, frontmatter, source)`. Return a string for indexing, an empty string to exclude the page or `undefined` for the existing callback. The [fixture adapter](prepare.ts) keeps the synchronous custom render for includes, snippets and fenced code. The same adapter is present in every run. The historical renderer ignores the new option.

The client build collects transformed pages, including cache hits, before serializing locale chunks. A missing transformed page fails the build. The server bundle skips the duplicate scan. In development the index tracks section IDs and included files per page, discards the previous records before replacement, and invalidates Vite's locale loader. Run `npm run build && npm run test:search` to test this path without Rust.
