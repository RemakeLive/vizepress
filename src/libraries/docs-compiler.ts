import { hash } from 'node:crypto'
import type { BuildCache } from './docs-cache.ts'

export function compilerKey(
  source: string,
  target: 'client' | 'server',
  settings: unknown,
) {
  return hash('sha256', JSON.stringify(['vize-0.898.0', target, settings, source]))
}

// Vize must process blocks that register styles or depend on external inputs.
// Cache only self-contained Markdown with generated scripts.
export function reusableModule(source: string) {
  return (
    /^<script lang="ts">\nexport const __pageData = JSON\.parse\("[^\n]*"\)\nexport default \{name:"[^\n]*"\}<\/script>\n<template><div>/.test(
      source,
    ) &&
    source.endsWith('</div></template>') &&
    !/<(?:style|script)\b/i.test(source.slice(source.indexOf('<template>')))
  )
}

export function compiledModule(
  cache: BuildCache,
  id: string,
  ssr: boolean,
  source: string,
  settings: unknown,
) {
  const key = compilerKey(source, ssr ? 'server' : 'client', settings)
  const name = (ssr ? 'server:' : 'client:') + id
  return {
    hit: cache.get<string>(name, key),
    store: (code: string) => cache.set(name, key, code),
  }
}
