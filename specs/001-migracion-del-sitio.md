# SPEC-001 · Independent trials and migration

## Local trial matrix

Use one archive from `npm pack --offline` for every project in a run. Install it through npm in temporary projects outside the package checkout. Use local caches and loopback servers. Record the tested revision, environment, project size, base path, observed behavior and outstanding failures.

| Consumer | Source | Local result |
| --- | --- | --- |
| Guide | Two Markdown pages and a public download | Passed root routing, explicit fragment, asset, Markdown output and consumer type checks. |
| Component library | One Markdown page and one Vue SFC | Passed prerender, counter hydration, development interaction and Markdown refresh under `/ui/`. |
| Language editions | Three public pages and one draft | Passed nested base routing, Japanese search and index exclusions. |
| Existing documentation site | Independent local copy | Pending. Inventory plugins, redirects, heading IDs, static assets, links and navigation before building. |
| Existing component library | Independent local copy | Pending. Check named slots, props, CSS, SSR dependencies and browser-only modules. |

For each external pilot, preserve the original project and its lockfile. Build both outputs in isolation. Compare paths, rendered IDs, search hits and asset requests. Exercise a reload on a deep URL, keyboard navigation, a missing page, JavaScript-disabled reading and an interactive component. Record every required edit. Restore the original dependencies and verify the original build.

## Later TikTools consumer

Start only after a verified npm release. Pin the new package and capture the application baseline at the same source revision. Keep TikTools generators, custom components, translation metadata, demo, deployment base and publisher in the app. Verify the shared selector and the English, Spanish, French, Japanese, Portuguese and Chinese editions. Recount the corpus at adoption time.

Compare stable IDs, translation keys, routes, anchors, navigation, search, canonical and alternate URLs, sitemap, Markdown exports and asset ownership. Run existing source, generator, demo and assembled-site browser checks. Rehearse rollback against a disposable local target, preserving the release feed and unrelated files. Keep the previous dependency lock and renderer available until cutover is accepted.
