# VizePress implementation and adoption plan

## Boundary

Develop and test VizePress in this repository. Keep application code, translations, deployment and demo integrations in TikTools. Evaluate dependencies and builds locally. Publish only after a separate release decision. TikTools can pin a verified npm version in a later change. Earlier application prototypes remain historical experiments.

## Architecture

1. Use [VitePress v2.0.0-alpha.21](https://github.com/vuejs/vitepress/tree/v2.0.0-alpha.21) as the primary compatibility reference and [v1.6.4](https://github.com/vuejs/vitepress/tree/v1.6.4) as the migration baseline. Maintain the MIT-licensed source and notices here. Compare public APIs, config, rendered pages and browser behavior when updating either reference.
2. Select the [project layout](src/node/configDirectory.ts) and load the [configuration](CONFIGURATION.md). Preserve [existing project conventions](MIGRATION.md) through config discovery, CLI aliases and package imports. Resolve locales, navigation, routing, source exclusions and build hooks through the Node API. Keep the simplified `docs/` conventions in [project.ts](src/node/project.ts) for projects without a root config or page.
3. Compile Markdown with the plugin chain, Shiki, frontmatter and includes. Preserve the original route ID for Vite, HMR and page hashes. [The Vize bridge](src/node/vize.ts) invokes the SFC compiler for the generated component beside the original Markdown. [Media handling](src/node/assets.ts) binds static URLs and preserves literal code and math.
4. Build client and server bundles. Prerender articles, generate search and sitemap assets, then run the configured hooks. Build in a temporary directory next to the destination. Commit the directory change after successful generation. Restore the prior directory if activation fails. Reserve the output exclusively for generated files.
5. Ship the CLI, default theme, runtime, scaffold templates and type declarations in one archive. Use strict TypeScript 7.1.0-beta for implementation, scripts and examples. Generate Vue declarations and check virtual TypeScript with Vize. Test consumer imports in both installation layouts.

## Incremental builds

The default build shares Markdown output with local search. Test [optional checkpoints and static articles](specs/incremental-pipeline.md) independently from a package migration. Keep the ordinary renderer available for unsupported pages and rollback. Use the [technical index](specs/README.md) to find measurements, controls and trade-offs.

## Acceptance sequence

| Stage | Evidence needed |
| --- | --- |
| Local compatibility | Run `npm run verify`. Validate the guide, component library, localized docs and showcase under two package names. Exercise a bad link and a post-render failure. |
| External pilots | Build disposable copies of two independently maintained documentation projects. Compare a reference build and the packed candidate on the same inputs. Include a custom component library. Record edits, unsupported behavior and rollback in [SPEC-001](specs/001-migracion-del-sitio.md). |
| Quality and performance | Check navigation, accessibility, metadata, no-script reading, SSR, hydration and search. Use [SPEC-002](specs/002-vize-rendimiento.md) to quantify cold and warm performance. Verify source exports against [SPEC-003](specs/003-markdown-llms.md). |
| Release candidate | Confirm stable compiler support, target runtimes, native bindings, clean installs without preloading, license coverage, API and package ownership. Freeze the tarball and record its digest. Prepare the public prerelease candidate separately from the existing GitHub-only alpha. |
| npm release | Publish only with approval. Verify the installed registry version against the accepted archive before planning any consumer migration. |
| TikTools adoption | Use a separate application change. Pin the release and preserve six language editions, translation keys, article IDs, paths, anchors, generated references, demo interfaces and archive policy. Rehearse rollback locally. Deployment requires a separate decision. |

For a local trial, discard the temporary project or restore its prior manifest, lock, renderer and output. Never push trial results to a remote repository or start a deployment as a verification step.
