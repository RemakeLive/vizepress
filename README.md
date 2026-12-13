# Replace VitePress with Vize and Vite

Build a static documentation site for TikTools with **Vite** and **Vize**. Vite runs the development server and builds the site assets. Vize compiles the existing Vue single-file components. A small renderer owned by TikTools turns canonical Markdown into static pages and preserves the site's URLs, navigation, search, and localized content. [Vite production builds](https://vite.dev/guide/build) · [Vize plugin for Vite](https://vizejs.dev/guide/vite-plugin/)

This plan covers the documentation build and publishing workflow. Start in `docs/` inside TikTools-app and reuse the existing documentation components, generated references, and separately built demo. The plan and contributor documentation are written in English. The published site retains all six language editions, with English as the source language for translations.

- [Implementation plan](PLAN.md) describes the architecture, development workflow, and rollout.
- [Roadmap](ROADMAP.md) defines the milestones and exit criteria.
- [SPEC-001 · Site migration and compatibility](specs/001-migracion-del-sitio.md)
- [SPEC-002 · Vite and Vize integration and performance](specs/002-vize-rendimiento.md)
- [SPEC-003 · Markdown and LLM documentation](specs/003-markdown-llms.md)
- [Contributor and agent instructions](AGENTS.md)

**Status.** Proposed. The reference revision is TikTools-app `4187ef2c6b592ef17166c7a29b1beb3416fe5327`. It contains 475 public Markdown pages, including the shared language selector. The previous plan recorded a source check of 4,339 internal links and images and 296 external references. The pilot will establish the rendered baseline and measure the replacement.
