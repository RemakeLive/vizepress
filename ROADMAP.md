# Vize Docs roadmap

## Local implementation

- [x] Keep the package, CLI and examples in an independent repository.
- [x] Port the MIT-licensed VitePress renderer, default theme and test suites to Vite and Vize.
- [x] Compile Markdown, Vue components, data loaders, dynamic pages and localized content.
- [x] Provide TypeScript scaffolds, public API declarations, theme extension points and local source exports.
- [x] Check templates with Vize and TypeScript 7.1.0-beta.
- [x] Verify development and production in Chromium, including nested bases, theme interaction, search, math and hydration.
- [x] Test one npm archive in five local consumers and retain the previous output after build failures.
- [x] Compare the VitePress reference documentation locally using [the HTML comparison tool](tests/compare.ts).

## Before an npm release

- [ ] Complete the [external pilot matrix](specs/001-migracion-del-sitio.md) with a second independently maintained project and the final release archive.
- [ ] Test additional VitePress 1.x custom themes and compiler-specific plugins. Record any required migration steps.
- [ ] Check keyboard navigation, accessibility, visual regressions and interactions beyond Chromium on Linux.
- [ ] Verify platform-specific native bindings, clean dependency installation and the stable TypeScript 7.1 compiler.
- [ ] Benchmark builds and edits using [SPEC-002](specs/002-vize-rendimiento.md).
- [ ] Validate standalone Markdown exports and article fallbacks using [SPEC-003](specs/003-markdown-llms.md).
- [ ] Review package ownership, licenses, public API, upgrade notes and artifact integrity. Obtain publication approval.

## After an approved release

- [ ] Pin the verified npm version in a separate TikTools change.
- [ ] Verify all six editions, generated references, demo integration, assembled site and rollback locally.
- [ ] Obtain a deployment decision independently of local acceptance.
