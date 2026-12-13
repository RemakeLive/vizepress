import { join } from 'node:path'
import { mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { OutputSession } from '../../libraries/docs-output.ts'
import type { SiteConfig } from '../config.ts'
import { checkpoint } from './cache.ts'
import { count } from '../profile.ts'

const sessions = new WeakMap<SiteConfig, OutputSession>()
export function output(config: SiteConfig) {
  return sessions.get(config)
}
export async function startOutput(config: SiteConfig, destination: string) {
  if (
    !process.env.VIZEDOCS_OUTPUT ||
    config.mpa ||
    config.transformHtml ||
    config.vite?.plugins ||
    config.vite?.build?.rolldownOptions?.plugins ||
    config.vite?.build?.rollupOptions?.plugins ||
    config.vite?.build?.write === false
  )
    return
  const cache = checkpoint(config)
  let previous = cache?.get<Record<string, string>>('output', '1')
  if (!cache) {
    try {
      previous = JSON.parse(await readFile(join(config.cacheDir, 'output.json'), 'utf8'))
    } catch {
      /* First build. */
    }
  }
  sessions.set(config, new OutputSession(config.outDir, destination, previous))
}
export async function finishOutput(config: SiteConfig) {
  const writer = output(config)
  if (!writer) return
  count('outputReused', writer.reused)
  count('outputWritten', writer.written)
  const cache = checkpoint(config)
  if (cache) {
    if (writer.written) cache.set('output', '1', writer.manifest)
    return
  }
  const file = join(config.cacheDir, 'output.json')
  const tmp = file + '.' + randomUUID()
  try {
    await mkdir(config.cacheDir, { recursive: true })
    await writeFile(tmp, JSON.stringify(writer.manifest))
    await rename(tmp, file)
  } catch {
    count('outputManifestFailed')
    await rm(tmp, { force: true }).catch(() => {})
  }
}
