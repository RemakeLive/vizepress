# TikTools documentation contributor guide

Start with [README.md](README.md) and [ROADMAP.md](ROADMAP.md). Use [SPEC-001](specs/001-migracion-del-sitio.md) for page migration, [SPEC-002](specs/002-vize-rendimiento.md) for the build, and [SPEC-003](specs/003-markdown-llms.md) for the Markdown corpus.

- Write migration plans, specs, and contributor documentation in English. Use English as the source for product documentation and maintain its five translated editions.
- Work in Markdown, the documentation renderer and configuration, and documentation tasks. Reuse the app, demo, and components through their existing interfaces.
- Preserve `docId`, `translationKey`, all six language variants, public paths, and documented anchors. Review changed canonical Markdown and update the corresponding review hashes. Propagate a changed English source revision to its translations after review.
- Verify claims against the code and contracts at the source revision. Edit reference inputs and regenerate their outputs.
- Link to canonical Markdown or its generated export. Keep internal and historical material out of public indexes and retain archived files under their repository policy.
- Run content and generation checks, assembled-site checks, and browser tests before switching renderers. Record the source revision, tool versions, runner, and cache conditions for every performance comparison.
