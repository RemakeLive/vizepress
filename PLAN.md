# Replace VitePress with Vize and Vite

## Decision and scope

Implement a TikTools documentation renderer on **standard Vite**, using **`@vizejs/vite-plugin`** as its Vue 3 compiler and **`markdown-it`** for Markdown parsing and rendering. The documentation layer owns the route manifest, static HTML, navigation, search, and Markdown exports. Keep the renderer specific to the TikTools corpus and reuse the current presentation and demo interfaces. The pinned toolchain and the existing Vue components must pass the pilot before cutover. [Vite JavaScript API](https://vite.dev/guide/api-javascript) · [Vize plugin for Vite](https://vizejs.dev/guide/vite-plugin/) · [markdown-it usage](https://github.com/markdown-it/markdown-it/blob/master/docs/usage.md)

Build the replacement alongside VitePress inside `docs/` in TikTools-app. That checkout owns the article sources, API contracts, Vue examples, and demo build. Keep the existing documentation commands and the static GitHub Pages deployment. Treat the app UI, app build, demo source, and release feed as existing interfaces.

## Build architecture

```text
Canonical Markdown + generated references + locale and navigation data
  -> parse and validate into a shared page manifest and document model
  -> render static HTML, sitemap, and locale search indexes
  -> generate standalone Markdown and llms.md

Existing Vue SFCs + docs-only adapters
  -> standard Vite + Vize -> server renderer and browser assets
  -> prerender known interactive blocks -> hydrate them in the browser

HTML + browser assets + public files + exports + .build-info.json -> dist/docs
dist/docs + separately built dist/demo -> existing assembler -> dist/site
```

| Layer | Implementation |
| --- | --- |
| Content preparation | Parse YAML frontmatter and Markdown, expand approved generated includes, and resolve links against the route manifest. Recognize the existing component blocks and slots as structured content. Share this stage across checks, HTML, search, and Markdown export. |
| Static renderer | Write one HTML file per public route. Generate the documentation frame, sidebar, breadcrumbs where present, in-page outline, previous and next links, locale controls, and SEO metadata from existing data. Use standard links for full-page navigation and keep article text readable before client scripts load. |
| Vue integration | Reuse the registered documentation components and examples through an explicit registry. Give those components the locale and deployment base through a docs-only adapter for the VitePress helpers they currently import. Render Vue blocks at build time and hydrate the interactive ones with the same props, slot content, and context. |
| Search | Build a local index per locale using the existing eligibility and tokenizer logic. Index eligible headings and body text from the prepared document. Load the active locale's index on demand and preserve keyboard controls and heading destinations. |
| Packaging | Use Vite's browser asset manifest to link versioned scripts, styles, and their dependencies. Assemble browser assets, public files, HTML, search, and Markdown into the docs artifact. Keep the server bundle in build staging. Emit the current provenance format and pass the artifact through the existing assembler. |

The baseline configuration owns the site base, locale metadata, and publication settings. The existing theme registers the components and extends the VitePress default theme. The replacement must supply the frame behavior that comes from that theme and retain the localized navigation, docs styles, and reusable components. [Pinned site configuration](https://github.com/RemakeLive/TikTools-app/blob/36be5e576a652273aa532167cc7ba47bf9c75dd8/docs/.vitepress/config.ts) · [Pinned theme entry](https://github.com/RemakeLive/TikTools-app/blob/36be5e576a652273aa532167cc7ba47bf9c75dd8/docs/.vitepress/theme/index.ts) · [Vite asset manifest integration](https://vite.dev/guide/backend-integration.html)

## Implementation baseline

The refreshed baseline uses TikTools-app `36be5e576` and VitePress `2.0.0-alpha.21`. The site now registers `TourFrame` and `SiteLanguageSwitcher` alongside the original documentation components. The adapter supplies page path and reactive theme state in addition to language and deployment base. The current corpus includes 481 pages. The shared selector opts out of search, leaving 480 downloadable articles. [Current theme](https://github.com/RemakeLive/TikTools-app/blob/36be5e576a652273aa532167cc7ba47bf9c75dd8/docs/.vitepress/theme/index.ts)

## Implementation sequence

1. **Capture the baseline.** Check out the pinned revision in isolation. Build the existing site and record the route, anchor, translation, search, and interactive contracts in [SPEC-001](specs/001-migracion-del-sitio.md). Save the baseline artifact and representative Playwright traces. If implementation starts on a newer revision, refresh the baseline and report corpus changes separately from renderer differences.
2. **Build the pilot.** Add a parallel candidate with separate outputs and an explicit docs-only Vite configuration. Serve the shared selector and the localized landing, installation, first LIVE, release list, control API, and one generated component reference in all six locales. Include a VitePress baseline, a candidate using the official Vue plugin as the control, and the same candidate using Vize. Prove actual Vize compilation and verify scoped slots, generated includes, the demo, and direct links before scaling. [SPEC-002](specs/002-vize-rendimiento.md)
3. **Run the whole corpus through the candidate.** Reuse the existing inventory and reference generators. Move validation off VitePress's Markdown API and compare the candidate with the baseline. Generate per-locale search, the sitemap, and the public Markdown index and exports. Review any canonical content changes in all affected translations. [SPEC-003](specs/003-markdown-llms.md)
4. **Cut over in a dedicated change.** Run the complete candidate and baseline checks against separate build outputs. Once the Vize candidate passes, point the existing docs commands and CI at it. Rehearse publication and restoration on an isolated Pages target, then verify the first authorized publication under the real base path. Keep the known-good revision and lockfile available for rollback.
5. **Remove VitePress.** On the staged branch, remove the docs dependency, retired configuration, and temporary comparison wiring. Keep reusable components and styles in a renderer-independent location. Prove that documentation validation, generation, tests, and publishing preparation run from a fresh checkout.

## Validation record

On 13 December 2026, [234a81b76](https://github.com/RemakeLive/TikTools-app/tree/234a81b76130a86c02581e93fad214b46ae166a1/docs/renderer) retired VitePress on the implementation branch. A fresh checkout with `bun ci` produced a byte-identical site manifest. [The site workflow](https://github.com/RemakeLive/TikTools-app/actions/runs/49131801490) passed with `mode=site` and `publish=false`. It retained the review artifact and skipped publication. Production still requires a separate release decision.

The parallel implementation is in TikTools-app commit `f531f2dbf` on `feat/vize-docs`. The baseline is `36be5e576`. The two revisions share the same canonical content, generated references, theme components, and demo. The implementation uses `docs/renderer/` for the site and `docs/scripts/markdown.ts` for parsing. To reproduce the parallel test, use the candidate commands at that revision. Commit `a0676ae43` switches the standard docs tasks and updates the four affected developer articles in all six locales.

| Check | Local evidence |
| --- | --- |
| VitePress baseline | The clean site build assembled 1,688 files. The validator inspected 483 HTML files and 37,213 internal targets. Eight baseline locale and search browser cases passed. |
| Vite and Vize candidate | The first full candidate assembled 1,184 files. The validator inspected 483 HTML files and 38,794 internal targets. The content check reported 481 pages, 4,594 internal links and images, and 290 external links. Reference checks covered 17 component families and 321 RPC methods. |
| Parity and exports | The renderer verifier checked 5,472 baseline article targets, 480 Markdown downloads, and 10,230 Markdown and search destinations. The shared selector has `search: false`. |
| Browser behavior | After correcting Escape handling in the search dialog, the full run passed 203 Chromium tests. The same task passed 35 source tests and 144 demo and guided-help tests. |
| Development | A local browser loaded the installation page under the configured base, selected the Linux tab, saw a Markdown edit, and received a Vue template update. Both edits were restored. |
| Final smoke checks | Chromium loaded the 37 pilot pages and the 404 page. Four additional reads passed with JavaScript disabled. All 37 publisher tests passed. |

The embedded demo renders in development. Its existing content security policy blocks the Vite WebSocket through the docs proxy on port 5173. For live edits to the demo itself, open [the direct demo server](http://127.0.0.1:4174/TikTools-app/demo/) during `docs dev`. Chromium confirmed the socket connects there. The documentation server handles its own Vue updates independently.

### Publication rehearsal

The existing publisher ran against a disposable local bare repository with a `gh-pages` branch containing the clean VitePress baseline, a synthetic update feed, `.nojekyll`, and a foreign file. The candidate plan listed 976 writes and 994 deletions. The rollback plan listed 1,480 writes and 490 deletions. Replanning after each publication produced zero changes. The restored Git tree matched the initial tree exactly. A separate read-only plan against Pages revision `8fd1616c9` listed 1,147 writes and 1,165 deletions. It left `updates/`, `.nojekyll`, and `CNAME` untouched. The remote and the local fixture have different starting trees.

Keep production staged. Before a future release, repeat the plan against the latest Pages head and review the owned paths. After publication, check a deep link, locale search and the embedded demo under `/TikTools-app/`. If a check fails, rebuild `36be5e576` with its locked dependencies, review the publisher plan against the new head, and restore only the manifest-owned paths. Repeat the smoke checks and confirm the release feed is unchanged.

## Commands and day-to-day workflow

| Existing entry point | Replacement behavior |
| --- | --- |
| `bun scripts/task.ts docs dev` | Serve manifest routes through Vite at the configured base. Refresh pages and affected indexes on Markdown, frontmatter, or reference-input changes. Use Vize HMR for Vue edits and serve the demo through its existing dev or built artifact. |
| `bun scripts/task.ts docs check` | Run source, metadata, link, anchor, generated-reference, and Vue type checks. |
| `bun scripts/task.ts docs build` | Check inputs, build the renderer and browser assets, and write the static docs artifact to `dist/docs`. |
| `bun scripts/task.ts docs preview` | Serve the built docs directory to check direct routes and asset paths without a rebuild. Use assembled-site preview to exercise demo links. |
| `bun scripts/task.ts docs test` | Keep source, demo, and guided-help coverage. Run Playwright against the assembled candidate after `site build`. |
| `bun scripts/task.ts site build` and `bun scripts/task.ts site preview` | Build and assemble docs and demo, check the combined output, and serve it under the shared deployment base. |

[Pinned task wiring](https://github.com/RemakeLive/TikTools-app/blob/36be5e576a652273aa532167cc7ba47bf9c75dd8/scripts/lib/site-tasks.ts) · [Pinned assembler](https://github.com/RemakeLive/TikTools-app/blob/36be5e576a652273aa532167cc7ba47bf9c75dd8/scripts/assemble-site.ts)

## Cutover and repository ownership

Keep the Vize cutover gated on route and anchor parity, full browser coverage, the agreed performance criteria, and a successful publishing and rollback rehearsal. If the Vize integration fails a gate, keep VitePress active and use the official Vue compiler variant to isolate the failure. Capture the toolchain, minimal failing fixture, and reproduction steps.

Consider a dedicated documentation repository after the replacement is stable and its ownership is agreed. A split requires one owner for canonical articles and immutable app-provided reference, schema, and demo artifacts identified by app commit. Validate the docs commit and the app artifact commit before assembling or publishing.
