# SPEC-003 · Markdown and public exports

## Alpha contract

A project contains `docs/index.md`, additional Markdown under `docs/`, optional `public/` assets and optional `components/*.vue` files. Only use trusted sources. Markdown permits raw HTML and Vue code executes during rendering.

| Input | Behavior |
| --- | --- |
| `docs/index.md` and `docs/guide/index.md` | Serve the base and the nested directory URL. |
| `docs/setup.md` | Emit `setup.html`. Rewrite Markdown links and preserve query strings and fragments. |
| YAML frontmatter | Optional text fields `title` and `lang` set the title and language. The default language is English. |
| `search: false` | Publish the HTML page and omit it from search, downloadable Markdown and the public index. |
| A Markdown path segment starting with a dot or underscore | Exclude that article from the generated site. Keep sensitive files outside project roots. |
| `## Setup {#install}` | Preserve the explicit anchor. Generate unique IDs for repeated headings. |
| `<Counter />` on its own surrounded by blank lines | Render `components/Counter.vue` and hydrate it in the browser. Props and named slots are pending. |

The static output includes `search.json`, `llms.md` and `markdown/<path>.md`. Search filters entries by page language. Downloads preserve the article body without YAML. The alpha retains component tags and original source links. Treat those files as source exports until fallback text and link rewriting are complete.

## Release gates

Generate readable alternatives for interactive examples. Rewrite links to eligible downloads or canonical HTML, preserve fragments and check every destination. Expand approved generated references with cycle and path checks. Keep internal material and archives out of public indexes. Test nested bases, exclusions, multilingual search and Markdown consumption without Vue. Keep release snapshots, reference contracts and product-specific transformations in consumer adapters.
