import { SITE_VERSION } from '../site-info'

export interface LandingLink {
  label: string
  href: string
  external?: boolean
}

export interface HeroArt {
  src: string
  alt: string
  width: number
  height: number
  label: string
  status: string
}

export interface HeroVisualContent {
  ariaLabel: string
  art: HeroArt
}

/** Copy-to-clipboard scaffold snippet under the hero primary action. */
export interface InstallSnippetContent {
  ariaLabel: string
  label: string
  command: string
  hint: string
  copy: {
    idle: string
    copied: string
    failed: string
  }
}

/** Data rendered by the live Stepper sample. */
export interface LiveSpecimen {
  headLabel: string
  status: string
  countLabel: string
  initial: number
  source: string
  include: LandingLink
}

export interface CalloutNote {
  kind: 'tip' | 'warning'
  title: string
  /** Body copy; backticked runs render as inline code. */
  body: string
}

/** Data rendered by the callouts sample. */
export interface CalloutsSpecimen {
  notes: CalloutNote[]
  details: { summary: string; source: string }
}

/** Data rendered by the local search sample. */
export interface SearchSpecimen {
  placeholder: string
  shortcut: string
  results: { section: string; heading: string; excerpt: string; match: string }[]
}

/** Data rendered by the content exports sample. */
export interface ExportsSpecimen {
  files: { name: string; note: string; code: string }[]
  note: string
}

export interface ClosingFact {
  label: string
  href?: string
}

/** One line of a terminal-style diff window. */
export interface DiffLine {
  kind: 'plain' | 'add' | 'remove'
  text: string
}

/** Terminal window carried by one entry path. */
export interface StartWindow {
  /** Accessible name for the window group. */
  ariaLabel: string
  /** Mono label at the start of the window bar. */
  label: string
  /** Short note beside the label. */
  note: string
  /** Optional diff shown above the command. */
  diff?: DiffLine[]
  command: string
}

export type PathTone = 'chrome' | 'stage'

/** One numbered step of the landing build path. */
export interface PathStep {
  /** Two digit numeral shown in the rail. */
  step: string
  kicker: string
  title: string
  description: string
  action: LandingLink
  /** Contextual label for the list of extra anchors. */
  moreLabel: string
  more: LandingLink[]
  tone: PathTone
}

/** One entry path into the merged "where to start" chapter. */
export interface StartPath {
  /** Mono label above the path title. */
  kicker: string
  title: string
  description: string
  /** Contextual label for the optional list of facts. */
  factsLabel?: string
  /** Facts written with backticked inline code fragments. */
  facts?: string[]
  window: StartWindow
  action: LandingLink
}

/** The live Stepper demo shared by the hero visual and step 02. */
const stepperSample = {
  headLabel: 'Live component · Stepper',
  status: 'Hydrated',
  countLabel: 'Count:',
  initial: 3,
  source: `<Stepper :initial="3">
  <template #label="{ count }">
    <strong>Count: {{ count }}</strong>
  </template>
</Stepper>`,
}

/** pages.svg artwork shared by the hero visual and step 04. */
const pagesArtwork = {
  src: '/pages.svg',
  alt: 'Generated Markdown and search index beside the built documentation pages',
  width: 460,
  height: 380,
}

export const heroContent = {
  eyebrow: 'Static docs with live Vue inside',
  titleLines: ['Write in Markdown.', 'Show it in Vue.'],
  subtitle:
    'Searchable docs, live Vue components and static HTML for every page.',
  actions: {
    primary: {
      label: 'Get started',
      href: '/guide/start',
    },
    secondary: {
      label: 'Live demo',
      href: '/guide/vue#props-and-slots',
    },
    migration: {
      label: 'Read the migration guide',
      href: '/guide/migration',
    },
  },
  install: {
    ariaLabel: 'Scaffold command',
    label: 'Scaffold a site',
    command: 'npx --no-install vizepress init docs',
    hint: 'Run in an empty project after installing the archive.',
    copy: {
      idle: 'Copy',
      copied: 'Copied',
      failed: 'Copy failed',
    },
  },
  meta: 'MIT · STATIC HTML OUTPUT · VUE 3 ISLANDS',
  visual: {
    ariaLabel:
      'Built static HTML pages with their generated Markdown and search index',
    art: {
      ...pagesArtwork,
      label: 'Static HTML output',
      status: 'Built',
    },
  } satisfies HeroVisualContent,
} satisfies {
  eyebrow: string
  titleLines: string[]
  subtitle: string
  actions: {
    primary: LandingLink
    secondary: LandingLink
    migration: LandingLink
  }
  install: InstallSnippetContent
  meta: string
  visual: HeroVisualContent
}

export const buildPath = {
  eyebrow: 'The build path',
  title: 'From a Markdown file to a site you can share.',
  lead: 'Four steps, each shown with a real sample rendered from the same Markdown and Vue the guides explain. Follow any step to the section that teaches it.',
  steps: [
    {
      step: '01',
      kicker: '::: tip · ::: code-group',
      title: 'Write it in Markdown.',
      description:
        'Callouts, tabbed code groups and highlighted changes are plain Markdown you can write, review and diff like any other file.',
      action: {
        label: 'Writing Markdown',
        href: '/guide/markdown#callouts',
      },
      moreLabel: 'More in Writing Markdown',
      more: [
        { label: 'Code groups', href: '/guide/markdown#code-groups' },
        { label: 'Changes', href: '/guide/markdown#changes' },
        { label: 'Tables', href: '/guide/markdown#tables' },
        { label: 'Math', href: '/guide/markdown#math' },
      ],
      tone: 'chrome',
    },
    {
      step: '02',
      kicker: '<Stepper :initial="3">',
      title: 'Show it live.',
      description:
        "A Vue component written into the page hydrates in place while the rest stays static HTML. Props, slots and the component's own source sit side by side.",
      action: {
        label: 'Vue components',
        href: '/guide/vue#props-and-slots',
      },
      moreLabel: 'More in Vue components',
      more: [
        { label: 'Component source', href: '/guide/vue#component-source' },
        {
          label: 'A second live component',
          href: '/guide/vue#a-second-live-component',
        },
      ],
      tone: 'stage',
    },
    {
      step: '03',
      kicker: "search: { provider: 'local' }",
      title: 'Make it findable.',
      description:
        'Ctrl+K opens a search index built from your pages at deploy time — no hosted service. Results carry excerpts and follow the active language edition.',
      action: {
        label: 'Local search',
        href: '/guide/configuration#local-search',
      },
      moreLabel: 'More in Local search',
      more: [
        {
          label: 'Language editions',
          href: '/guide/configuration#language-editions',
        },
      ],
      tone: 'chrome',
    },
    {
      step: '04',
      kicker: 'llms.md · search.json · markdown/',
      title: 'Ship it — and share it.',
      description:
        'Every published page is written out as clean Markdown beside the static HTML — an index AI assistants can follow, a local search index, and the source of each page. Tools read the same docs your readers do.',
      action: {
        label: 'Exports in the reference',
        href: '/reference#content-exports',
      },
      moreLabel: 'More about exports',
      more: [
        { label: 'Base paths', href: '/guide/configuration#base-paths' },
        { label: 'Typed API', href: '/reference#typed-api' },
      ],
      tone: 'chrome',
    },
  ],
} satisfies {
  eyebrow: string
  title: string
  lead: string
  steps: PathStep[]
}

/** package.json dependency swap shared by the migration band and start paths. */
const migrationWindow: StartWindow = {
  ariaLabel: 'package.json dependency change and build command',
  label: 'package.json',
  note: 'dependency change',
  diff: [
    { kind: 'plain', text: '"devDependencies": {' },
    { kind: 'remove', text: '"vitepress": "^2.0.0-alpha.21"' },
    {
      kind: 'add',
      text: `"vitepress": "file:./remakelive-vizepress-${SITE_VERSION}.tar.gz"`,
    },
    { kind: 'plain', text: '}' },
  ],
  command: 'npx --no-install vitepress build docs',
}

export const startSection = {
  eyebrow: 'Where to start',
  title: 'Start fresh, or keep the site you have.',
  lead: 'Start from an empty folder with the archive, or try the renderer on a throwaway copy of an existing VitePress site — the configuration, theme imports, routes and output path stay in place.',
  paths: [
    {
      kicker: 'New site',
      title: 'Getting started',
      description:
        'Install the archive and build a page from an empty folder.',
      factsLabel: 'What the guide walks through',
      facts: [
        'Install the archive from the release',
        'Create a page and a config file',
        'Start the server and check the output',
      ],
      window: {
        ariaLabel: 'Scaffold command',
        label: 'terminal',
        note: 'scaffold a site',
        command: 'npx --no-install vizepress init docs',
      },
      action: {
        label: 'Start from scratch',
        href: '/guide/start',
      },
    },
    {
      kicker: 'Coming from VitePress',
      title: 'Migrating from VitePress',
      description:
        'Swap one dependency on a disposable copy, then compare the two sites side by side.',
      factsLabel: 'What stays in place',
      facts: [
        'Existing `.vitepress` config and theme',
        'CLI aliases `vizepress`, `vizedocs`, `vitepress`',
        'Move to `@remakelive/vizepress` when ready',
      ],
      window: migrationWindow,
      action: {
        label: 'Read the migration guide',
        href: '/guide/migration',
      },
    },
  ],
} satisfies {
  eyebrow: string
  title: string
  lead: string
  paths: StartPath[]
}

export const liveSpecimen: LiveSpecimen = {
  ...stepperSample,
  include: {
    label: '<<< ../components/Stepper.vue',
    href: '/guide/vue#component-source',
  },
}

export const calloutsSpecimen: CalloutsSpecimen = {
  notes: [
    {
      kind: 'tip',
      title: 'Example',
      body: 'Place a short suggestion beside the step where a reader needs it.',
    },
    {
      kind: 'warning',
      title: 'Check the base',
      body: 'A project hosted at `/manual/` needs the same base in development and production.',
    },
  ],
  details: {
    summary: 'Show the Markdown',
    source: '::: tip Example\nUse the same base for both commands.\n:::',
  },
}

export const searchSpecimen: SearchSpecimen = {
  placeholder: 'Search docs',
  shortcut: 'Ctrl K',
  results: [
    {
      section: 'Site configuration',
      heading: 'Base paths',
      excerpt:
        'For a site served at /manual/, put the base in the configuration. The renderer adds the base.',
      match: 'base',
    },
    {
      section: 'Getting started',
      heading: 'Start the server',
      excerpt:
        'Press Ctrl+K or Command+K, search for installation and press Enter.',
      match: 'installation',
    },
  ],
}

export const exportsSpecimen: ExportsSpecimen = {
  files: [
    {
      name: 'llms.md',
      note: 'For AI assistants',
      code: `# VizePress

- [Getting started](/markdown/guide/start.md)
- [Writing Markdown](/markdown/guide/markdown.md)
- [Vue components](/markdown/guide/vue.md)`,
    },
    {
      name: 'search.json',
      note: 'For on-site search',
      code: `[
  {
    "title": "Site configuration",
    "lang": "en-US",
    "href": "/guide/configuration",
    "text": "## Base paths\\nFor a site served at /manual/, put the base…"
  }
]`,
    },
    {
      name: 'markdown/',
      note: 'For reusing your pages',
      code: `# Getting started

VizePress turns a folder of Markdown into a
static documentation site with a home page,
guides and local search.

::: tip Prefer a generated project?
Run \`npx --no-install vizepress init docs\`.
:::`,
    },
  ],
  note: 'Off by default. Turn it on when your sources are public; search: false keeps drafts out.',
}

export const closingBar = {
  title: 'Static by default. Live where it counts.',
  text: 'Every page builds to plain HTML that loads fast and stays readable. Where a reader needs to try something, the example beside it is a real Vue component.',
  actions: {
    explore: {
      label: 'Explore docs',
      href: '/guide/start',
    },
    migration: {
      label: 'Migration guide',
      href: '/guide/migration',
    },
    reference: {
      label: 'Reference',
      href: '/reference',
    },
  },
  facts: [
    { label: "base: '/vizepress/'", href: '/guide/configuration#base-paths' },
    { label: 'Static HTML output' },
    { label: 'MIT license' },
    { label: 'Node 22.18+' },
  ],
} satisfies {
  title: string
  text: string
  actions: {
    explore: LandingLink
    migration: LandingLink
    reference: LandingLink
  }
  facts: ClosingFact[]
}
