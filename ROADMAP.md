# VizePress roadmap

## Local implementation

- [x] Keep the package, CLI and examples in an independent repository.
- [x] Port the MIT-licensed VitePress renderer, default theme and test suites to Vite and Vize.
- [x] Compile Markdown, Vue components, data loaders, dynamic pages and localized content.
- [x] Provide TypeScript scaffolds, public API declarations, theme extension points and local source exports.
- [x] Check templates with Vize and TypeScript 7.1.0-beta.
- [x] Verify development and production in Chromium, including nested bases, theme interaction, search, math and hydration.
- [x] Test one npm archive in five local consumers and retain the previous output after build failures.
- [x] Compare the VitePress reference documentation locally using [the HTML comparison tool](tests/compare.ts).
- [x] Build VitePress 1.6.4 and Vue3 Carousel 0.15.1 documentation with an npm file dependency. Restore the component library baseline and compare it again.
- [x] Exercise the old navigation imports, legacy config options, local search and the VitePress 1.6.4 development and production browser suites.
- [x] Check keyboard interaction, hydration and accessibility in Chromium, Firefox and WebKit on Linux. Record the [screenshots and compatibility results](specs/001-migracion-del-sitio.md).

## Local performance work

- [x] Record [production builds](specs/static-build.md) and [native backend experiments](specs/native-results.md) on the same input per trial.
- [x] Share repeated Shiki work and isolate optional dependencies. Measure [local search and package size](specs/lean-search.md).
- [x] Measure [five build libraries](specs/build-library-results.md) separately and together.
- [x] Verify optional [incremental builds](specs/incremental-results.md), including one-page edits and capacity checks through 10,000 synthetic articles.
- [x] Document the [migration path](MIGRATION.md) and [typed configuration](CONFIGURATION.md).

## GitHub distribution

- [x] Build, install and checksum the compiled archive with the [release workflow](RELEASING.md).
- [x] Deploy the documentation and interactive Vue demo through GitHub Pages.

## Before an npm release

- [ ] Repeat the [external pilot matrix](specs/001-migracion-del-sitio.md) with the final release archive. Review the documented 1.x differences with each consumer.
- [ ] Test compiler-specific plugins, additional custom themes, assistive technologies and operating systems.
- [ ] Verify platform-specific native bindings, clean dependency installation and the stable TypeScript 7.1 compiler.
- [ ] Repeat build and edit benchmarks for the release candidate using [SPEC-002](specs/002-vize-rendimiento.md).
- [ ] Validate standalone Markdown exports and article fallbacks using [SPEC-003](specs/003-markdown-llms.md).
- [ ] Review package ownership, licenses, public API, upgrade notes and artifact integrity. Obtain publication approval.

## After an approved release

- [ ] Pin the verified npm version in a separate TikTools change.
- [ ] Verify all six editions, generated references, demo integration, assembled site and rollback locally.
- [ ] Obtain a deployment decision independently of local acceptance.
