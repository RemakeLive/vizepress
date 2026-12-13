# Documentation migration roadmap

## Staged delivery on 13 December 2026

Phases 0 through 4 are complete on [the implementation branch](https://github.com/RemakeLive/TikTools-app/tree/feat/vize-docs). [CI passed](https://github.com/RemakeLive/TikTools-app/actions/runs/49131801490) and the local rollback restored the complete starting tree. Publication and live verification remain deferred by request. Phase 5 requires a separate ownership decision.

| Phase | Deliverable | Exit criteria |
| --- | --- | --- |
| 0. Baseline | Build VitePress from the pinned TikTools-app revision. Capture the published route and anchor manifest, browser cases, and performance data. | The inventory accounts for the shared language selector and 80 pages per locale. The baseline artifact, commands, toolchain, and measurements are reproducible. |
| 1. Vite and Vize pilot | Build a parallel static renderer for the shared selector and representative pages in all six locales. Compare the same Vite build with the official Vue compiler and with Vize. | Direct links, localized navigation, scoped slots, tabs, demo embeds, generated includes, and Vue HMR work. Confirm that Vize handles the intended SFCs in both server and browser builds. |
| 2. Full corpus | Build all documented routes with the shared content pipeline. Add locale search, the sitemap, and generated Markdown exports. | Validate each article and its metadata, translations, links, assets, and anchors. Verify Japanese and Chinese search, interactive behavior, and Markdown download and indexing rules. |
| 3. Cutover | Run candidate CI, rehearse publishing and rollback, and switch documentation tasks in a dedicated change. | Compatibility and performance reports pass. The tested publishing plan preserves the release feed and foreign paths. A known-good revision can be rebuilt and restored. |
| 4. Cleanup | Verify the staged site and remove the old docs dependency and migration wiring. Update contributor commands and CI notes. | A clean checkout builds and validates the site without VitePress. The assembled preview passes direct-link, search, and demo smoke checks. |
| 5. Repository split, if approved | Choose corpus ownership and define the immutable reference and demo artifact contract. | An independent build verifies both source revisions and reproduces the site manifest. |

Use the pilot matrix in [SPEC-001](specs/001-migracion-del-sitio.md) and the benchmark setup in [SPEC-002](specs/002-vize-rendimiento.md).
