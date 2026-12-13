# Vize Docs roadmap

## Complete locally

- [x] Keep the renderer in its own Git repository with no application imports.
- [x] Build an npm archive with a CLI, typed API and declarations using strict TypeScript 7.1.
- [x] Validate Markdown, prerender Vue through Vize and Vite, hydrate components and produce a searchable static site.
- [x] Install the same archive in three isolated example projects and run local Chromium checks.

## Before npm publication

- [ ] Test independent real-world project copies and record results in the [trial matrix](specs/001-migracion-del-sitio.md).
- [ ] Resolve compatibility gaps in slots, component props, theme extension, redirects, metadata, localized navigation and Markdown exports.
- [ ] Add automated Vue template type checks compatible with TypeScript 7.1 and confirm the release compiler version.
- [ ] Measure representative build, update and browser costs following [SPEC-002](specs/002-vize-rendimiento.md).
- [ ] Confirm supported runtimes and native Vize packages on each supported platform. Test a clean npm install without pre-seeding.
- [ ] Review the package name, license, public API, release notes, artifact contents and upgrade procedure. Obtain publication approval.

## After a verified npm release

- [ ] Pin the published package in a separate TikTools change. Implement only the consumer adapter there.
- [ ] Compare the application against its current baseline, preserve all six locales and verify rollback locally.
- [ ] Request a separate deployment decision after acceptance.

The [implementation plan](PLAN.md) defines the gates. Local example success does not authorize publishing, application changes or deployment.
