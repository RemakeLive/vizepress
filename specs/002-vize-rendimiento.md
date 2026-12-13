# SPEC-002 · Type safety, compilation and performance

## Local toolchain

Use the exact TypeScript 7.1 beta in the lockfile. Author only TypeScript and Vue components with TypeScript setup blocks. The strict compiler checks source, tests and scripts. The setup check parses Vue files and checks extracted scripts. Template behavior is currently tested in Chromium. Add full template type checking before release.

Vite owns development, asset resolution, bundling and preview. Vize compiles the Vue shell and consumer components in both browser and server builds. The package uses Vue as a peer. The build emits declarations and runtime files into ignored output. The package test must resolve the public declarations from an installed archive.

Run the [local commands](../README.md) from a clean checkout. Record the OS, CPU, memory, Node, npm, Bun, TypeScript, Vue, Vite, Vize and browser versions. Confirm actual Vize compilation, native binding availability, SSR output and hydration without browser errors. Record any dependency cache preparation.

## Benchmark protocol

Prior app-specific prototype results are historical. Benchmark this package on independent inputs before claiming any improvement.

1. Pin the fixture revision, package archive digest and baseline version. Use identical content, assets, component behavior and deployment base. Check output parity first.
2. Compare VitePress, the standalone package with the official Vue plugin as an experimental control, and the same package with Vize. Keep the control isolated from the shipped dependency tree.
3. Separate cold installation, cold build and warm rebuild results. Rotate run order for at least seven successful samples per configuration. Serialize heavy work. Record wall time, peak memory, browser asset bytes and output size.
4. Measure Markdown and Vue edit latency from file write to visible change. Test first load, deep links and search on small and large corpora. Include failed samples and explain the cause.
5. Report medians, ranges, regressions and reproduction steps. Require functional parity for each supported feature. Resolve material regressions or document an accepted tradeoff before release.
