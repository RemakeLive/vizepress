import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'
import type { SiteConfig } from '../config.js'
import type { PageMeta } from '../plugin.js'
import { isRelativeBase } from '../shared.js'

export async function exportMarkdown(
  config: SiteConfig,
  metadata: Record<string, PageMeta>,
) {
  const base = isRelativeBase(config.site.base) ? './' : config.site.base
  const folder = resolve(config.outDir, 'markdown')
  const index = ['# ' + config.site.title]
  const records = []
  for (const file of Object.keys(metadata).sort()) {
    const article = metadata[file]?.article
    if (!article || file === '404.md') continue
    const target = resolve(folder, file)
    if (!target.startsWith(folder + sep))
      throw Error('Invalid Markdown destination: ' + file)
    const { title, lang, body } = article
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, body)
    const encoded = file.split('/').map(encodeURIComponent).join('/')
    index.push(
      '- [' +
        title.replace(/[\[\]]/g, '\\$&') +
        '](' +
        base +
        'markdown/' +
        encoded +
        ')',
    )
    const href =
      base +
      encoded
        .replace(/(^|\/)index\.md$/, '$1')
        .replace(/\.md$/, config.cleanUrls ? '' : '.html')
    records.push({ title, lang, href, text: title + ' ' + body })
  }
  await writeFile(resolve(config.outDir, 'llms.md'), index.join('\n\n') + '\n')
  await writeFile(resolve(config.outDir, 'search.json'), JSON.stringify(records))
}
