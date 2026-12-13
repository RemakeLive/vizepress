# SPEC-003 · Markdown and LLM documentation

**Status.** Verified on the staged branch with 480 downloadable articles and one public index. See the [validation record](../PLAN.md#validation-record). HTML and downloadable Markdown use the same reviewed source and generated references.

## Sources and outputs

| Path | Contract |
| --- | --- |
| `README.md`, `AGENTS.md`, `PLAN.md`, `ROADMAP.md`, `specs/*.md` | Write migration, technical planning, and contributor material in English. |
| `docs/content/<locale>/` | Canonical product documentation. Keep English as the source language and maintain the `es`, `fr`, `ja`, `pt`, and `zh` editions alongside `en`. Keep the existing shared selector at `docs/content/index.md`. |
| `dist/docs/llms.md` | Publish a concise index with direct links to eligible Markdown files grouped by locale and audience. |
| `dist/docs/markdown/<locale>/…/*.md` | Publish each eligible article at a stable Markdown URL that mirrors its source path. Publish the shared selector at `markdown/index.md` if eligible. |

## Preparation and export

1. Parse YAML frontmatter and GitHub Flavored Markdown features used in the corpus, including tables, links, images, and fenced code. Preserve explicit headings and anchors, command examples, and translations. Route legacy documentation syntax through an adapter that recognizes code fences and registered component blocks.
2. Expand includes from the generated reference directory. Resolve their relative links in the context of the source fragment before rewriting links for each output. Preserve version, source links, Markdown tables, and code blocks. Fail on missing or cyclic includes and keep the generators as the authority for their output.
3. Use the shared page manifest for links in HTML, Markdown, and `llms.md`. In Markdown exports, rewrite article links to their Markdown counterparts when they are exported, retain fragments and query strings, and link to the canonical web page when an eligible article references a public page outside the export. Link images and demo URLs under the shared deployment base. Carry the source commit and canonical HTML URL with each article.
4. Generate readable text from the same content model used by the website. Keep all installation tab instructions under labeled sections. Preserve slot text for steps and callouts. Give demo blocks a description and a link to the existing full demo with the appropriate locale and scenario. Generate release text and links from the same release data. Preserve heading IDs through Markdown-compatible anchors and verify referenced fragments in a rendered export.
5. Apply the shared reviewed-public eligibility predicate to the search index and LLM index. Omit internal, historical, unreviewed, and explicitly excluded entries from the public index and export. Retain archived files under their existing repository policy. If a consumer requires `llms.txt`, generate it from the same index.

## Acceptance criteria

- Account for every baseline page in the shared manifest, including any intentionally excluded pages. Check that each listed Markdown file exists under the public base, declares its locale and source revision, and resolves its links, images, and fragments.
- Validate `docId`, `translationKey`, all six locale variants where applicable, and review hashes. Reuse existing hashes for unchanged Markdown bodies. Review each changed body and synchronize its revision metadata with the English source and corresponding translations.
- Rebuild with the same source and inputs and compare sorted index entries and file hashes. Verify that the export includes complete generated reference text and contains zero unresolved includes, Vue tags, or private entries.
- Follow an installation guide and an API reference from the index using only the downloaded Markdown. Verify the equivalent HTML routes retain access to the existing interactive examples.
