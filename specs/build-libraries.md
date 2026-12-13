# Experimental build libraries

[Measured results](build-library-results.md) cover 84 production builds and 168 local browser checks.

The five libraries ship as TypeScript subpath exports of `@remakelive/vizepress`. They share one optional Node addon. None requires a TikTools checkout or an installed Rust toolchain at runtime. Each optimization is off unless explicitly enabled for a production build. Development and hot updates retain Vite's normal invalidation behavior.

## Try the libraries locally

Use the locked dependencies and build the renderer first. The following example uses the cache and four workers.

```sh
bun ci --offline
npm run build
VIZEDOCS_CACHE=demo-v1 VIZEDOCS_WORKERS=4 node dist/cli.js build examples/showcase
VIZEDOCS_CACHE=demo-v1 VIZEDOCS_WORKERS=4 node dist/cli.js build examples/showcase
```

To evaluate the Rust paths, use the local Rust workspace and the existing native build script. This script also builds the separate query experiment and requires the `wasm32-unknown-unknown` target. The options shown here never load that query engine.

```sh
npm run native:build
VIZEDOCS_ADDON="$PWD/target/release/docs.node" \
VIZEDOCS_CACHE=demo-v1 VIZEDOCS_WORKERS=4 \
VIZEDOCS_STATIC=dictionary VIZEDOCS_SEARCH=gzip \
VIZEDOCS_PROFILE=/tmp/vizedocs-profile.json \
node dist/cli.js build examples/showcase
```

Omit the environment variables and rebuild to return to the original pipeline. A failed generation keeps the previous site. The checkpoint is committed after output replacement and can be removed independently from the site's cache directory.

## Library contracts

| Import suffix | Responsibility | Activation |
| --- | --- | --- |
| `/docs-cache` | `BuildCache.open`, typed reads, writes and atomic checkpoint replacement | Set `VIZEDOCS_CACHE` to a nonempty build version |
| `/docs-graph` | `DependencyGraph.track` replaces edges and `affected` finds reverse dependencies through cycles | Used by the persistent cache |
| `/docs-ssr` | `renderPool` runs a server entry on a bounded pool of Node workers | Set `VIZEDOCS_WORKERS` to a positive integer |
| `/docs-static` | `compactBlocks` produces optional expressions for verified static content | Set `VIZEDOCS_STATIC=dictionary` with an addon |
| `/docs-search` and `/search-encoder` | `decodeLocale` in the browser and `encodeLocale` in Node | Set `VIZEDOCS_SEARCH=gzip` with local MiniSearch |

### Cache validity

Use the cache with trusted, stable inputs only. Its V8 data contains page text, source paths, metadata and generated code. Keep the cache outside the published site and out of untrusted shared storage. The SHA-256 checksum detects truncation and accidental corruption. It provides no authentication. The cache stores only entries used by the successful build. Unchanged warm builds skip rewriting the checkpoint.

Change the cache version when upgrading the renderer, modifying dependencies, changing external environment data or changing plugins with inputs outside the recorded graph. Leave caching off for nondeterministic renderers, hooks with side effects, time-sensitive content, mutable external services or inputs that change during a build. Use a separate cache directory per concurrent build.

- Global inputs include configuration files and dependencies reported by Vite, resolved site and Markdown settings, routes, rewrites, public HTML paths, Node version and time zone. Adding, deleting or renaming a page invalidates the page inventory conservatively.
- Per-page keys include transformed source, path and Git timestamp when enabled. Markdown includes and snippets are fingerprinted by content with BLAKE3 in Rust or SHA-256 in Node. A missing dependency invalidates the consuming entry.
- The cache stores the Markdown result, including highlighted HTML, the prepared template and static groups, search records, serialized locale indexes and eligible Vue SSR results. Vize owns compilation of Vue components. Both Vite bundles still run. A custom search renderer runs again on invalidation. The locale index changes when the ordered records change.
- Server cache keys include the emitted page code plus shared server chunks. Cross-page imports trigger conservative invalidation. Final HTML, metadata, asset links and output hooks are assembled on each build.
- Dynamic routes, MPA builds, page data transforms and explicitly disabled Markdown caching bypass the persistent cache. A custom post-render hook bypasses both the SSR cache and worker pool.

### Parallel rendering

Use workers only when each page can render independently. Each worker loads the same Vue server bundle once and handles up to four routes per message. The pool caps the requested size at eight and the available logical CPUs. The main process assembles HTML and collects icons. Vue watcher handles stay inside the worker. A failed batch retries through the ordinary renderer. A failure there propagates to the staged build. The 404 route uses the main thread.

### Static navigation

The existing Vize compatibility path decides which subtrees are safe for static rendering. Interactive components, custom compiler semantics and dynamic subtrees retain their normal behavior. Rust counts repeated fragments inside static HTML and chooses up to 64 entries per block. The client page module expands the dictionary using string replacement. HTML with a conflicting sentinel and blocks without a byte saving retain their literals. SSR HTML and lean hydration files keep the existing representation. A missing binding skips this experiment.

### Local search

The transport treats MiniSearch JSON as opaque UTF-8 bytes. Rust in `docs-index` or Node zlib compresses each locale independently. A versioned base64 envelope is used only when smaller than the input. The browser decodes with `DecompressionStream` when the locale module is loaded. Use only on supported browsers. MiniSearch still handles tokenization, ranking, full-text matching and custom callbacks. The original JSON loader remains the default. The native WASM query prototype takes precedence when explicitly enabled. HTTP compression can erase raw size savings or increase transfer. Measure compressed responses on the target host.
