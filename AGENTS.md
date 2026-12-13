# Contributor instructions

Read [README.md](README.md), [PLAN.md](PLAN.md) and [ROADMAP.md](ROADMAP.md) first.

- Keep this repository independent. Avoid app source imports, absolute workspace paths and sibling repository dependencies. TikTools will consume the released npm package later.
- Write all documentation in English. Keep language samples as test data. Use strict TypeScript 7.1 for all authored code and Vue setup scripts. Keep generated runtime files and archives out of Git.
- Verify locally with the locked cache, type checks, content tests and packed consumer tests. Use disposable projects and loopback servers. Do not publish, push, trigger remote workflows or change the application during evaluation.
- Follow [SPEC-001](specs/001-migracion-del-sitio.md) for future compatibility work, [SPEC-002](specs/002-vize-rendimiento.md) for measurements and [SPEC-003](specs/003-markdown-llms.md) for public content.
- In a later authorized TikTools migration, reuse existing application and demo interfaces. Preserve docId, translationKey, all six language editions, routes, anchors and archive policy. Review hashes only for actual content changes. Regenerate references from verified contracts. Check content, generated outputs, the assembled site and browser behavior before switching renderers.
