# SPEC-003 · Markdown and public exports

## Content roots

A configured site reads `.vizepress/config.ts` from the selected root and supports `srcDir`, `srcExclude`, public assets and Vue components. See [configuration](../CONFIGURATION.md) for project layouts and [migration](../MIGRATION.md) for the legacy `.vizedocs` and `.vitepress` directories. The simplified layout uses `docs/index.md`, optional `public/` assets and `components/*.vue` relative to a project root with no page or config of its own. Use only trusted sources. Raw HTML and Vue can execute code during rendering.

| Input | Behavior |
| --- | --- |
| `index.md` and `guide/index.md` | Serve the root and nested directory URL. |
| `setup.md` | Emit `setup.html`. With clean URLs, configure the host to serve it at `/setup`. |
| YAML frontmatter | Supply titles, descriptions, layout, outline, navigation and per-page settings. Set language editions through site locales. |
| `search: false` | Keep the HTML page while excluding it from the built-in local search and optional source exports. |
| Drafts | In simplified projects, paths starting with a dot or underscore are excluded. In configured projects use `srcExclude` and verify the output. |
| `## Setup {#install}` | Use an explicit fragment ID. Duplicate generated headings receive distinct IDs. |
| Vue components | Register a global component or import it in `<script setup lang="ts">`. Use props, events, scoped slots and scoped styles. |
| Includes and snippets | Expand Markdown includes through the renderer. Render source snippets, regions, math and code groups for the HTML site. |

## Source downloads

Set `markdownExports: true` to generate `llms.md`, `search.json` and `markdown/<path>.md` inside the static output. The simplified layout enables this by default. The optional JSON index is separate from the default theme's local search engine. The download body omits frontmatter but can retain Vue source, component tags, snippet directives and original links. Use the canonical Markdown or its reviewed export when linking to sources.

Keep secrets, internal documents, historical content and private includes outside public roots. Review included material and public assets before sharing an archive. Excluding a page from search does not prevent direct access to its HTML.

## Before release

Provide readable alternatives for interactive components in standalone exports. Rewrite links to eligible downloads or canonical HTML and verify fragments. Test source paths, cycles, include boundaries, multilingual search and nested bases. Keep archived content under the consumer's retention policy and out of public indexes.
