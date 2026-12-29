# Site configuration

Use `defineConfig` for TypeScript completion and checks in `docs/.vizepress/config.ts`. This guide assumes you pass `docs` as the CLI root.

## Base paths

For a site served at `/manual/`, put the base in the configuration. Keep navigation paths relative to the site root. The renderer adds the base.

```ts
import { defineConfig } from '@remakelive/vizepress'

export default defineConfig({
  title: 'Handbook',
  base: '/manual/',
  srcExclude: ['**/drafts/**'],
  themeConfig: {
    nav: [{ text: 'Setup', link: '/guide/setup' }],
    search: { provider: 'local' }
  }
})
```

Place `logo.svg` in `docs/public/` and reference it as `![Logo](/logo.svg)`. Check the rendered image under the nested base. If you enable `cleanUrls`, configure the host to serve extensionless routes from the matching HTML files.

## Language editions

Give each edition its own directory. The default edition uses `docs/index.md`. A Japanese edition could start at `docs/ja/index.md`. Locale keys match the path prefixes.

```ts
import { defineConfig } from '@remakelive/vizepress'

export default defineConfig({
  locales: {
    root: { label: 'English', lang: 'en' },
    ja: { label: 'Japanese', lang: 'ja' }
  },
  themeConfig: { search: { provider: 'local' } }
})
```

Test the language switcher from the home page and a nested article. Open search in each edition and verify that the result opens the intended translated section.

## Local search

Open search with Ctrl+K or Command+K. Use the arrow keys to change the active result. Enter follows the link and Escape returns focus to the opener.

Detailed results load excerpts on demand. Set `themeConfig.search.options.detailedView` to `true` to start with excerpts, `false` to omit them, or `'auto'` to let readers switch. Local search uses the active locale's index.

## Theme customization

To extend the default theme, create `docs/.vizepress/theme/index.ts`. Put `style.css` beside it.

```ts
import type { Theme } from '@remakelive/vizepress'
import DefaultTheme from '@remakelive/vizepress/theme'
import './style.css'

export default { extends: DefaultTheme } satisfies Theme
```

Use theme variables to set the accent color and surfaces. Check contrast in both modes; the live demo switches every token when `.dark` is active.

```css
:root {
  --vp-c-brand-1: #5b3df5;
  --vp-c-bg: #ffffff;
}

.dark {
  --vp-c-brand-1: #b7a6ff;
  --vp-c-bg: #15151a;
}
```

See the [CLI and API](../reference.md) for build commands and source downloads, or read the [Vue components guide](./vue.md) to embed a live demo.
