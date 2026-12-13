# Replace VitePress with Vize and Vite

TikTools now builds a staged static documentation site with **Vite** and **Vize**. Vite runs the development server and builds the site assets. Vize compiles the existing Vue single-file components. A small renderer owned by TikTools turns canonical Markdown into static pages and preserves the site's URLs, navigation, search, and localized content. [Vite production builds](https://vite.dev/guide/build) · [Vize plugin for Vite](https://vizejs.dev/guide/vite-plugin/)

This plan covers the documentation build and publishing workflow. Start in `docs/` inside TikTools-app and reuse the existing documentation components, generated references, and separately built demo. The plan and contributor documentation are written in English. The published site retains all six language editions, with English as the source language for translations.

- [Implementation plan](PLAN.md) describes the architecture, development workflow, and rollout.
- [Roadmap](ROADMAP.md) defines the milestones and exit criteria.
- [SPEC-001 · Site migration and compatibility](specs/001-migracion-del-sitio.md)
- [SPEC-002 · Vite and Vize integration and performance](specs/002-vize-rendimiento.md)
- [SPEC-003 · Markdown and LLM documentation](specs/003-markdown-llms.md)
- [Contributor and agent instructions](AGENTS.md)

## Implementation

As of 13 December 2026, [the implementation branch](https://github.com/RemakeLive/TikTools-app/tree/feat/vize-docs) is staged at [234a81b76](https://github.com/RemakeLive/TikTools-app/commit/234a81b76130a86c02581e93fad214b46ae166a1). [GitHub Actions](https://github.com/RemakeLive/TikTools-app/actions/runs/49131801490) built and tested the site with publishing disabled. The local rollback restored the original Git tree exactly.

The refreshed baseline is `36be5e576a652273aa532167cc7ba47bf9c75dd8`. Its 481 pages include the shared selector and 80 pages in each of the six locales. The source check found 4,594 internal links and images and inventoried 290 external links. The original design used `4187ef2c`, which had 475 pages.

The staged branch uses Vite and Vize through the normal task commands. Run these from a clean checkout of TikTools-app.

```sh
bun ci
bun scripts/task.ts docs check
bun scripts/task.ts site build
bun scripts/task.ts docs test
bun scripts/task.ts site preview
```

Use `bun scripts/task.ts docs dev` for live editing with the demo proxy. The combined preview is at `http://127.0.0.1:4173/TikTools-app/`. The downloadable index lives at `dist/site/llms.md`. The site build validates the HTML and Markdown outputs.

To compare against the original renderer, build `36be5e576` in a separate checkout and run `node docs/renderer/verify.ts /path/to/baseline/dist/site` from the candidate root after building. See the [validation record](PLAN.md#validation-record) for test results and the development demo limitation.
