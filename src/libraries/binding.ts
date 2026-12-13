import { createRequire } from 'node:module'
import { resolve } from 'node:path'

export interface Accelerators {
  precompress?(data: Buffer, format:string): Buffer
  outputHashes?(data: Buffer[]): string[]
  snapshot(files: string[]): string
  affected(graph: string, changes: string[]): string[]
  packBlocks(html: string[]): string
  compressLocale(text: string): Buffer
}

export function accelerators(): Accelerators | undefined {
  const path = process.env.VIZEDOCS_ADDON
  if (!path) return
  try {
    const mod: Partial<Accelerators> = createRequire(import.meta.url)(resolve(path))
    if (
      typeof mod.snapshot === 'function' &&
      typeof mod.affected === 'function' &&
      typeof mod.packBlocks === 'function' &&
      typeof mod.compressLocale === 'function'
    )
      return mod as Accelerators
  } catch {
    // An absent binding or incompatible ABI leaves the normal pipeline intact.
  }
}
