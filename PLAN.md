# Independent package and adoption plan

## Product boundary

Build a reusable documentation generator here. Its public interface consists of the `vizedocs` CLI, typed build and server functions, and the documented project layout. A consumer supplies Markdown, public assets and optional Vue components. The generator owns routing, validation, rendering, search, browser assets and downloadable content.

TikTools owns its articles, translation reviews, API generators, custom theme, embedded demo and deployment. It will consume an npm version after the package passes independent trials and is released. Keep the application unchanged throughout these trials. The previous app-specific prototype and its Git commits remain historical experiments. Its tests and timings do not establish compatibility or performance for this package.

## Engineering decisions

1. Write implementation, tests, build scripts and examples in TypeScript. Pin `typescript@7.1.0-beta` for the local evaluation and check strict types, indexed access and optional properties. Check Vue setup scripts separately and exercise templates in Chromium. Keep compiler output out of Git. Ship generated runtime files and declarations together.
2. Read the project from an explicit root. Validate article metadata, internal links, asset paths and heading targets before rendering. Use one route function for Markdown, static HTML and development.
3. Use Vite with Vize for server and browser compilation. Prerender Vue and HTML for static output. Hydrate the browser with validated page data. During development Vite serves the shell and refreshes changed Markdown.
4. Stage each build in a temporary project directory. Only replace the consumer's dedicated output after rendering all pages. Preserve the previous output on validation or rendering errors.
5. Verify the installed archive from outside this checkout. Test consumers cannot import this repository's source or resolve dependencies through its parent directory. Use local caches, temporary files and loopback servers. Keep remote CI, Git pushes, npm publication and Pages deployment outside the local workflow.

## Trial sequence

| Stage | Evidence required to proceed |
| --- | --- |
| Independent examples | The packed CLI builds a guide, a component library and localized docs. Test direct links, SSR, hydration, search, exports, hidden drafts and development reloads. |
| External pilots | Try the same archive in at least two independently maintained, disposable local project copies. Include an existing VitePress site with real navigation and custom components. Record unsupported syntax, required configuration and migration cost. |
| Compatibility and performance | Compare equivalent inputs under the same base. Verify routes and anchors, no-script reads, accessibility, missing-page handling, large-site search and supported platform installs. Follow [SPEC-001](specs/001-migracion-del-sitio.md) and [SPEC-002](specs/002-vize-rendimiento.md). |
| Release candidate | Freeze the CLI, typed API and content format. Verify declarations against a consumer, clean installs without preloaded dependencies, package contents, license, ownership, upgrade notes and rollback. Require explicit release approval before enabling publication. |
| npm release | Publish a versioned archive only after approval. Verify the published artifact and its integrity against the tested candidate before proposing application work. |
| TikTools adoption | Open a separate app change that pins the npm release. Keep application-specific behavior in an adapter. Run the six-language compatibility suite locally before changing the default renderer. |

## Local acceptance record

On 13 December 2026 the alpha was evaluated locally on Linux x64 with Node 26.15.0, npm 12.2.3, Bun 1.4.4 canary, TypeScript 7.1.0-beta, Vite 8.4.2, Vize 0.898.0, Vue 3.5.47 and Playwright 1.65.2. The [README](README.md) lists the commands. All three sample consumers used the same archive. The consumer type test covers the exported build result and rejects a string port. The guide trial also confirmed that a broken link fails the build and preserves the previous HTML. The setup-script check does not statically check Vue template expressions.

These are small fixtures with cached dependencies. External pilots, cold installs, platform coverage and production-scale measurements remain open. Keep `private: true` until the release decision. For a failed local trial, discard the temporary consumer or reinstall the previous archive. Production rollback belongs to the later application migration.
