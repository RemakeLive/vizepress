import {
  REPO_URL,
  SITE_RELEASE_LABEL,
  SITE_VERSION,
} from '../../../site-info'

export interface ProposalLink {
  label: string
  href: string
  external?: boolean
}

export interface CapabilityItem {
  step: string
  title: string
  description: string
  tag: string
  href: string
  linkLabel: string
}

export interface SpecimenMeta {
  id:
    | 'callouts'
    | 'code-group'
    | 'diff'
    | 'table'
    | 'math'
    | 'search'
    | 'exports'
  kicker: string
  title: string
  description: string
  href: string
  linkLabel: string
  tone: 'chrome' | 'stage'
  span: 4 | 5 | 6 | 7
}

export interface DiffLine {
  kind: 'plain' | 'add' | 'remove' | 'highlight'
  text: string
}

export const heroCopy = {
  eyebrow: 'Static docs with live Vue inside',
  titleLines: ['Write in Markdown.', 'Show it in Vue.'],
  subtitle:
    'Searchable docs, live Vue components and static HTML for every page.',
  actions: {
    primary: { label: 'Get started', href: '/guide/start' },
    secondary: { label: 'Live demo', href: '/guide/vue#props-and-slots' },
    repo: { label: 'GitHub', href: REPO_URL, external: true },
  },
  meta: 'MIT · Static HTML output · Vue 3 islands',
  visual: {
    ariaLabel: 'Live Counter preview',
    cueLabel: 'Live component',
    status: 'Live',
    windowTitle: 'title: Live component — Command / Markdown',
    commentLine: '# Hello World',
    componentLine: '<Counter :start="5" />',
    previewTitle: 'Live preview',
    previewComponent: 'Counter',
    counterStart: 5,
    flowStatic: 'static HTML',
    flowLive: 'hydrates here',
  },
} satisfies {
  eyebrow: string
  titleLines: string[]
  subtitle: string
  actions: {
    primary: ProposalLink
    secondary: ProposalLink
    repo: ProposalLink
  }
  meta: string
  visual: {
    ariaLabel: string
    cueLabel: string
    status: string
    windowTitle: string
    commentLine: string
    componentLine: string
    previewTitle: string
    previewComponent: string
    counterStart: number
    flowStatic: string
    flowLive: string
  }
}

export const capabilitiesSection = {
  kicker: 'Capabilities',
  title: 'Six pieces, one Markdown file.',
  lead: 'The page, the live example and the search index ship from the same small set of source files.',
}

export const capabilities = [
  {
    step: '01',
    title: 'Live examples beside the docs',
    description:
      'Drop a Vue component into Markdown and let readers try it without leaving the page.',
    tag: 'hydrates in place',
    href: '/guide/vue#props-and-slots',
    linkLabel: '/guide/vue',
  },
  {
    step: '02',
    title: 'Static HTML first',
    description:
      'Every page renders to static HTML. Only the interactive examples hydrate in the browser.',
    tag: 'static output',
    href: '/guide/vue',
    linkLabel: '/guide/vue',
  },
  {
    step: '03',
    title: 'Markdown that reads well',
    description:
      'Callouts, code groups, line highlights, tables and math on top of standard Markdown.',
    tag: 'one authoring format',
    href: '/guide/markdown',
    linkLabel: '/guide/markdown',
  },
  {
    step: '04',
    title: 'Search that finds the section',
    description:
      'Ctrl+K opens a local index per language, with keyboard results and excerpts on demand.',
    tag: 'Ctrl K',
    href: '/guide/configuration#local-search',
    linkLabel: '/guide/configuration',
  },
  {
    step: '05',
    title: 'Migrate without a rewrite',
    description:
      'Swap one dependency and keep your VitePress config, theme imports and output path.',
    tag: 'from VitePress',
    href: '/guide/migration',
    linkLabel: '/guide/migration',
  },
  {
    step: '06',
    title: 'Docs ready for AI agents',
    description:
      'Publish llms.md, a search index and the original Markdown beside the static HTML.',
    tag: 'content exports',
    href: '/reference#content-exports',
    linkLabel: '/reference',
  },
] satisfies CapabilityItem[]

export const liveDemoSection = {
  kicker: 'Live demo',
  title: 'One component. Two faces.',
  text: 'The same Markdown file renders static HTML for readers and hydrates the example only where it can be touched.',
  code: `<Stepper :initial="3">
  <template #label="{ count }">
    <strong>Count: {{ count }}</strong>
  </template>
</Stepper>`,
  sourceHref: '/guide/vue#props-and-slots',
  sourceLabel: 'Markdown source',
  run: {
    headLabel: 'Live component · Stepper',
    status: 'Hydrated',
    countLabel: 'Count:',
    initial: 3,
    includeLabel: '<<< ../components/Stepper.vue',
    includeHref: '/guide/vue#component-source',
  },
}

export const specimensSection = {
  kicker: 'Specimens',
  title: 'This page is the demo.',
  lead: 'A design preview of the Markdown blocks the guides explain. Each caption links to its live documentation section.',
}

export const specimens: SpecimenMeta[] = [
  {
    id: 'callouts',
    kicker: 'Callouts',
    title: 'Notes beside the step',
    description:
      'Tips, warnings and collapsible details around plain Markdown.',
    href: '/guide/markdown#callouts',
    linkLabel: '/guide/markdown#callouts',
    tone: 'chrome',
    span: 6,
  },
  {
    id: 'code-group',
    kicker: 'Code groups',
    title: 'Tabbed code',
    description: 'A CLI command and a typed API call in one block.',
    href: '/guide/markdown#code-groups',
    linkLabel: '/guide/markdown#code-groups',
    tone: 'stage',
    span: 6,
  },
  {
    id: 'diff',
    kicker: 'Line diff',
    title: 'Highlight changes',
    description: 'Removed and added lines plus a highlighted line.',
    href: '/guide/markdown#changes',
    linkLabel: '/guide/markdown#changes',
    tone: 'stage',
    span: 7,
  },
  {
    id: 'table',
    kicker: 'Tables',
    title: 'Files and routes',
    description: 'Plain Markdown tables with inline code.',
    href: '/guide/markdown#tables',
    linkLabel: '/guide/markdown#tables',
    tone: 'chrome',
    span: 5,
  },
  {
    id: 'math',
    kicker: 'Math',
    title: 'Inline and display equations',
    description: 'Turn math on when the site needs it.',
    href: '/guide/markdown#math',
    linkLabel: '/guide/markdown#math',
    tone: 'chrome',
    span: 4,
  },
  {
    id: 'search',
    kicker: 'Local search',
    title: 'Search opens at Ctrl K',
    description:
      'Keyboard results and excerpts loaded on demand for each locale.',
    href: '/guide/configuration#local-search',
    linkLabel: '/guide/configuration#local-search',
    tone: 'chrome',
    span: 4,
  },
  {
    id: 'exports',
    kicker: 'Content exports',
    title: 'Docs ready for agents',
    description:
      'llms.md, a search index and the source pages beside the static HTML.',
    href: '/reference#content-exports',
    linkLabel: '/reference#content-exports',
    tone: 'chrome',
    span: 4,
  },
]

export const codeGroupTabs = [
  {
    id: 'cli',
    label: 'CLI',
    code: 'npx --no-install vizepress build docs --base /manual/',
  },
  {
    id: 'ts',
    label: 'TypeScript',
    code: "import { buildSite } from '@remakelive/vizepress'\nawait buildSite({ root: 'docs', base: '/manual/' })",
  },
]

export const diffLines = [
  { kind: 'plain', text: "import { defineConfig } from '@remakelive/vizepress'" },
  { kind: 'plain', text: '' },
  { kind: 'remove', text: "const previous = defineConfig({ base: '/' })" },
  { kind: 'add', text: "const current = defineConfig({ base: '/manual/' })" },
  { kind: 'plain', text: '' },
  { kind: 'highlight', text: 'export { previous, current }' },
] satisfies DiffLine[]

export const tableRows = [
  { file: 'index.md', route: '/' },
  { file: 'guide/index.md', route: '/guide/' },
  { file: 'guide/start.md', route: '/guide/start.html' },
]

export const exportFiles = [
  { name: 'llms.md', note: 'Markdown index for agents' },
  { name: 'search.json', note: 'Local search index' },
  { name: 'markdown/', note: 'Original source pages' },
]

export const migrationSection = {
  kicker: 'Migration',
  title: 'Keep the site. Swap one dependency.',
  text: 'Try the renderer on a copy of an existing VitePress project. The configuration, theme imports, routes and output path stay in place.',
  action: { label: 'Read the migration guide', href: '/guide/migration' },
}

export const migrationLines: DiffLine[] = [
  { kind: 'plain', text: '"devDependencies": {' },
  { kind: 'remove', text: '"vitepress": "^2.0.0-alpha.21"' },
  {
    kind: 'add',
    text: `"vitepress": "file:./remakelive-vizepress-${SITE_VERSION}.tar.gz"`,
  },
  { kind: 'plain', text: '}' },
]

export const migrationCommand = 'npx --no-install vitepress build docs'

export const closingSection = {
  title: 'Ship docs your readers can poke.',
  text: 'Every page is static HTML until a reader needs the example. Then the example comes alive.',
  actions: {
    explore: { label: 'Explore docs', href: '/guide/start' },
    migration: { label: 'Migration guide', href: '/guide/migration' },
    reference: { label: 'Reference', href: '/reference' },
  },
  facts: [
    { label: 'Static HTML output' },
    { label: 'MIT license' },
    { label: 'Node 22.18+' },
    {
      label: `Alpha 1 · ${SITE_RELEASE_LABEL}`,
      href: `${REPO_URL}/releases/tag/${SITE_RELEASE_LABEL}`,
    },
  ],
} satisfies {
  title: string
  text: string
  actions: {
    explore: ProposalLink
    migration: ProposalLink
    reference: ProposalLink
  }
  facts: { label: string; href?: string }[]
}
