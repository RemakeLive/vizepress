# SPEC-001 · Site migration and compatibility

**Status.** Verified on the staged branch against 481 pages and 5,472 baseline article targets. See the [validation record](../PLAN.md#validation-record).

## Baseline manifest

Use the reference revision from [README.md](../README.md). Enumerate the shared root page and 80 pages in each of `en`, `es`, `fr`, `ja`, `pt`, and `zh`. Record each Markdown source path, published URL, output file, rendered anchor IDs, title, locale, `docId`, `translationKey`, navigation position, search eligibility, includes, and component usage. Record canonical and alternate URLs from the assembled output. Include public assets and auxiliary routes such as the sitemap and 404 page in the artifact comparison.

Reuse `docs/inventory.json`, `docs/migration-map.json`, the existing content checks and generation scripts, and the deployed base from `siteConfig()`. Use the original VitePress output as the comparison for rendered IDs, including anchors introduced by generated content or Vue components. [Pinned VitePress configuration](https://github.com/RemakeLive/TikTools-app/blob/36be5e576a652273aa532167cc7ba47bf9c75dd8/docs/.vitepress/config.ts)

## Pilot matrix

Run the same cases in all six locales where a localized route exists.

| Fixture | Verify |
| --- | --- |
| `/` and `/<locale>/` | Language selector, localized landing, existing navigation, scoped slot links, and direct loading with the Pages base. |
| `/<locale>/user/installation.html` | Rendered Windows and Linux instructions, keyboard-operable tabs, requirements and steps, and direct fragment links. |
| `/<locale>/user/first-live.html` | Automatic iframe loading, accessible frame titles, independent demo scenarios and panels, reset behavior, and full-demo links. |
| `/<locale>/releases/` | Localized dates and labels, platform filters, and release asset destinations. |
| `/<locale>/developer/control-api.html` and `/<locale>/developer/components/buttons.html` | Generated reference text, tables, code fences, stable block IDs, relative links, and the component demo. |

Verify any registered component absent from these fixtures before closing the full-corpus phase.

## Required parity

| Surface | Acceptance check |
| --- | --- |
| URLs and assets | Serve `/TikTools-app/`, locale and section indexes with trailing slashes, article URLs with `.html`, and direct fragments. Audit every baseline public route, anchor, and asset reference against the static candidate. Require a tested redirect for any approved route exception. Verify the real 404 response and asset paths under the configured base. |
| Identity, localization, and SEO | Retain `docId`, `translationKey`, frontmatter review fields, six locales, and the shared selector. Link locale switches to the counterpart and carry valid fragments. Check document `lang`, canonical URL, six `hreflang` alternates, `x-default`, and sitemap entries. |
| Navigation and accessibility | Preserve locale and audience groups, sidebar order, outline and section links, previous and next links, edit links, and last-updated metadata where present. Verify responsive layout, theme switch, skip link, tab navigation, visible focus, and mobile navigation. |
| Search | Apply the reviewed-public eligibility rule, including the `search: false`, internal, and historical exclusions. Validate locale-scoped results and deep links, no-results behavior, and keyboard controls. Use the existing tokenizer and exercise Japanese and Chinese compound queries. |
| Interactive content | Preserve documentation tabs, callouts, landing and release interactions, and the existing demo scenarios and options. Check load, close, reset, controls, storage isolation, and message handling against the current behavior. Confirm the static article and fallback links are usable before hydration. |
| Build and assembly | Emit `dist/docs/index.html`, the static route tree, and `dist/docs/.build-info.json`. Use the existing provenance writer and verify source commit, base, artifact kind, and dirty state at assembly. Consume `dist/demo` as the separate demo artifact. |

[Pinned site validator](https://github.com/RemakeLive/TikTools-app/blob/36be5e576a652273aa532167cc7ba47bf9c75dd8/scripts/check-site.ts) · [Pinned browser suite](https://github.com/nglmercer/TikTools-app/tree/4187ef2c6b592ef17166c7a29b1beb3416fe5327/tests/site)

## Validation and rollback

1. Run `bun scripts/task.ts docs check` and `bun docs/scripts/generate-references.ts --check` through the normal docs workflow. Build and assemble VitePress and the candidate in separate worktrees or isolated outputs. Diff their manifests and check all rendered HTML and Markdown links. Keep DOM selector updates confined to the renderer change and preserve behavioral assertions.
2. Run `bun scripts/task.ts site build` and `bun scripts/task.ts docs test` with the candidate active in its checkout. Exercise Playwright on the assembled site, including direct requests to nested paths, locale switches, search, and embedded demos.
3. Build from a clean checkout under the official base. Run `bun scripts/publish-site.ts --artifact dist/site --source-commit <commit>` in its default planning mode for the intended repository. Inspect writes and deletions against the current Pages head and verify hashes and ownership. Rehearse both publication and rollback on an isolated Pages target containing an existing site manifest, `updates/`, and foreign paths.
4. Retain the last known-good source revision and lockfile. If the first production publication regresses, rebuild the complete known-good site and publish it through the same manifest-aware publisher after validating its plan against the current head. Verify that the restored routes, demo, and release feed still resolve.

[Pinned publishing workflow](https://github.com/RemakeLive/TikTools-app/blob/36be5e576a652273aa532167cc7ba47bf9c75dd8/.github/workflows/site.yml) · [Pinned publisher](https://github.com/RemakeLive/TikTools-app/blob/36be5e576a652273aa532167cc7ba47bf9c75dd8/scripts/publish-site.ts)
