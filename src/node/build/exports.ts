import { outputPath } from '../../libraries/outputPath.ts'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { SiteConfig } from '../config.js'
import type { PageMeta } from '../plugin.js'
import { isRelativeBase } from '../shared.js'

export async function exportMarkdown(
  config: SiteConfig,
  metadata: Record<string, PageMeta>,
) {
  const base = isRelativeBase(config.site.base) ? './' : config.site.base
  const folder = outputPath(config.outDir, 'markdown')
  const index = ['# ' + config.site.title]
  const records = []
  for (const file of Object.keys(metadata).sort()) {
    const article = metadata[file]?.article
    if (!article || file === '404.md') continue
    const target = outputPath(folder, file)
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
  await writeFile(outputPath(config.outDir, 'llms.md'), index.join('\n\n') + '\n')
  await writeFile(outputPath(config.outDir, 'search.json'), JSON.stringify(records))
}
