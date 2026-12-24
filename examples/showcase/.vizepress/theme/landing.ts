import { REPO_URL } from '../site-info'

export interface LandingLink {
  label: string
  href: string
  external?: boolean
}

export interface QuickStartCardContent {
  eyebrow: string
  title: string
  description: string
  snippet: string
  action: LandingLink
  tone: 'accent' | 'outline' | 'neutral'
}

export interface CapabilityHighlight {
  title: string
  description: string
}

export const heroContent = {
  eyebrow: 'Static docs with live Vue inside',
  titleLines: ['Write in Markdown.', 'Show it in Vue.'],
  subtitle:
    'Searchable docs, live Vue components and static HTML for every page.',
  primaryAction: {
    label: 'Get started',
    href: '/guide/start',
  },
  secondaryAction: {
    label: 'Live demo',
    href: '/guide/vue#props-and-slots',
  },
  repoAction: {
    label: 'GitHub',
    href: REPO_URL,
    external: true,
  },
  visual: {
    windowTitle: 'title: Live Component',
    commentLine: '# Hello World',
    componentLine: '<Counter :start="5" />',
    previewTitle: 'Live Preview',
    previewComponent: 'Counter',
    status: 'Live',
    commandLabel: 'Command',
    commandTarget: 'Markdown',
    counterStart: 5,
  },
} satisfies {
  eyebrow: string
  titleLines: [string, string]
  subtitle: string
  primaryAction: LandingLink
  secondaryAction: LandingLink
  repoAction: LandingLink
  visual: {
    windowTitle: string
    commentLine: string
    componentLine: string
    previewTitle: string
    previewComponent: string
    status: string
    commandLabel: string
    commandTarget: string
    counterStart: number
  }
}

export const quickStartSection = {
  eyebrow: 'Quick start',
  title: 'Three ways in',
}

export const quickStartCards: QuickStartCardContent[] = [
  {
    eyebrow: 'SETUP / CLI',
    title: 'Set up the CLI',
    description:
      'Create a docs folder and start the development server in one command.',
    snippet: 'npx vizepress init my-docs',
    action: { label: 'Start the guide', href: '/guide/start' },
    tone: 'accent',
  },
  {
    eyebrow: 'REFERENCE / API',
    title: 'Reference and API',
    description:
      'Find every CLI command, site option and the typed Node API on one page.',
    snippet: 'export default defineConfig({ ... })',
    action: { label: 'Read the reference', href: '/reference' },
    tone: 'outline',
  },
  {
    eyebrow: 'DEMO / VUE',
    title: 'Live Vue demo',
    description:
      'See a Vue component hydrate next to the Markdown instructions that explain it.',
    snippet: '<Counter :initial="10" />',
    action: {
      label: 'Open the live demo',
      href: '/guide/vue#props-and-slots',
    },
    tone: 'neutral',
  },
]

export const capabilitiesSection = {
  eyebrow: 'Capabilities',
  title: 'Latest Capabilities',
  developerEyebrow: 'Highlights',
  developerTitle: 'Developer Highlights',
}

export const featuredCapability = {
  title: 'Live examples beside the docs',
  description:
    'Drop a Vue component into Markdown and let readers try it without leaving the page.',
}

export const capabilityHighlights: CapabilityHighlight[] = [
  {
    title: 'Zero-config Dev Server',
    description:
      'Start editing Markdown and Vue components with a single command.',
  },
  {
    title: 'Markdown-Vue Bridge',
    description:
      'Use components, slots and directives directly inside Markdown.',
  },
  {
    title: 'Hydration on Demand',
    description:
      'Ship static HTML and hydrate only the interactive examples.',
  },
]

export const developerHighlight = {
  quote:
    'VizePress keeps our guide and our live examples in one Markdown file. Editing a demo takes seconds.',
  author: {
    initials: 'AR',
    name: 'Alex Rivera',
    role: 'Docs engineer, RemakeLive',
  },
  card: {
    title: 'Try a live component',
    description: 'Open the Vue guide and change the counter yourself.',
    action: {
      label: 'Demo',
      href: '/guide/vue#props-and-slots',
    },
  },
} satisfies {
  quote: string
  author: { initials: string; name: string; role: string }
  card: { title: string; description: string; action: LandingLink }
}

export const closingBar = {
  items: [
    'Vite Powered',
    'Vue 3 Composition',
    'SEO Ready',
    'Static HTML Output',
  ],
  action: {
    label: 'Explore docs',
    href: '/guide/start',
  },
} satisfies {
  items: string[]
  action: LandingLink
}
