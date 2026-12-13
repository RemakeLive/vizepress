import { hash } from 'node:crypto'
import { existsSync, statSync } from 'node:fs'
import { isAbsolute } from 'node:path'
import type { Rolldown } from 'vite'
import type { BuildCache } from './docs-cache.ts'

type Artifact = Rolldown.OutputChunk | Rolldown.OutputAsset
export type Shell = Pick<Rolldown.RolldownOutput, 'output'>

// Snapshot only data the page writer consumes. Rolldown's live output
// contains native handles and lazy accessors which cannot be serialized.
export function reuseShell(cache: BuildCache, ssr: boolean, inputs: unknown) {
  const key = hash('sha256', JSON.stringify(inputs))
  const id = 'shell:' + (ssr ? 'server' : 'client')
  return {
    restore: () => cache.get<Shell & { hashes: Record<string, string> }>(id, key),
    store(result: Shell, watchFiles: string[], hashes: Record<string, string>) {
      const files = new Set<string>()
      const output = result.output.map((item) => {
        if (item.type === 'asset')
          return { type: item.type, fileName: item.fileName, source: item.source }
        for (const name of item.moduleIds) watchFiles.push(name)
        const {
          type,
          code,
          fileName,
          name,
          imports,
          dynamicImports,
          facadeModuleId,
          isEntry,
          moduleIds,
        } = item
        return {
          type,
          code,
          fileName,
          name,
          imports,
          dynamicImports,
          facadeModuleId,
          isEntry,
          moduleIds,
        }
      })
      for (const file of watchFiles) {
        const abs = file.split('?')[0]
        if (isAbsolute(abs) && existsSync(abs) && statSync(abs).isFile()) files.add(abs)
      }
      cache.set(id, key, { output: output as Artifact[], hashes }, [...files])
    },
  }
}
