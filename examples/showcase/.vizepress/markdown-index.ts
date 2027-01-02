// These six public sources back both the development index and its downloads.
// The production build generates its own index and files via markdownExports.
export const markdownPages = [
  { title: 'Getting started', file: 'guide/start.md' },
  { title: 'Site configuration', file: 'guide/configuration.md' },
  { title: 'Writing Markdown', file: 'guide/markdown.md' },
  { title: 'Vue components', file: 'guide/vue.md' },
  { title: 'Migrating from VitePress', file: 'guide/migration.md' },
  { title: 'CLI and API', file: 'reference.md' },
]

export const markdownIndex =
  '# VizePress\n\n' +
  markdownPages.map(({ title, file }) => `- [${title}](markdown/${file})`).join('\n') +
  '\n'
