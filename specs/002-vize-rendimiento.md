# SPEC-002 · Type safety, compilation and performance

## Local toolchain

Use the exact TypeScript 7.1 beta in the lockfile. Author Node and browser code in TypeScript and use TypeScript setup blocks in Vue. Keep the optional native libraries in the Rust workspace and validate the TypeScript adapters with the same strict compiler. The strict compiler checks package source, scripts and local tests. The Vize native checker generates virtual TypeScript for Vue scripts and templates, which TypeScript then checks. Vize also generates the packaged component declarations. TypeScript also checks dependency declarations, benchmark tools, showcase configuration and compatibility fixtures. Development dependencies supply the browser and optional search types used in these checks. The extra checks for unchecked indexed access and exact optional properties run for the compiler bridge, media handling, content validation, tooling and consumer type trial. The ported renderer uses standard strict mode. The upstream fixtures run through Vitest.

Vite owns development, asset resolution, bundling and preview. Vize compiles the Vue shell and consumer components in both browser and server builds. The package uses Vue as a peer. The build emits declarations and runtime files into ignored output. The package test must resolve the public declarations from an installed archive.

Run the [local commands](../README.md) from a clean checkout. Record the OS, CPU, memory, Node, npm, Bun, TypeScript, Vue, Vite, Vize and browser versions. Confirm actual Vize compilation, native binding availability, SSR output and hydration without browser errors. Record any dependency cache preparation.

## Local evaluation

The 13 December 2026 run used Linux x64 on an AMD BC-250 with 12 logical CPUs and 14 GiB of visible memory. Tool versions were Node 26.15.0, npm 12.2.3, Bun 1.4.4 canary, TypeScript 7.1.0-beta, Vite 8.4.2, Vize 0.898.0, Vue 3.5.47 and Playwright 1.65.2 with Chromium. The [reference trial](001-migracion-del-sitio.md) checked content equivalence using local dependencies. It did not collect the repeated samples required for a speed comparison.

The [build-only comparison](static-build.md) measures the stock CLI and the optimized fork with the original TikTools configuration. It tracks the static Markdown optimization independently of the native experiments.

The [technical index](README.md#performance-guides) links the subsequent cache, search, asset and incremental experiments to their results and reproduction commands.

## Single-pass search and native experiments

The [local benchmark](native-results.md) holds Vite, Vue and Vize fixed and uses an isolated copy of the six-language corpus. It evaluates the original fork, shared TypeScript rendering, native Markdown, native indexing, both backends and the fontless theme. The [protocol and commands](../bench/README.md) are independent of the broader compiler comparison below.

## Benchmark protocol

Prior app-specific prototype results are historical. Benchmark this package on independent inputs before claiming any improvement.

1. Pin the fixture revision, package archive digest and baseline version. Use identical content, assets, component behavior and deployment base. Check output parity first.
2. Compare VitePress, the standalone package with the official Vue plugin as an experimental control, and the same package with Vize. Keep the control isolated from the shipped dependency tree.
3. Separate cold installation, cold build and warm rebuild results. Rotate run order for at least seven successful samples per configuration. Serialize heavy work. Record wall time, peak memory, browser asset bytes and output size.
4. Measure Markdown and Vue edit latency from file write to visible change. Test first load, deep links and search on small and large corpora. Include failed samples and explain the cause.
5. Report medians, ranges, regressions and reproduction steps. Require functional parity for each supported feature. Resolve material regressions or document an accepted tradeoff before release.
