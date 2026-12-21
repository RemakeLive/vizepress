import path from 'node:path'

import pm from 'picomatch'
import {
  loadConfigFromFile,
  normalizePath,
  type Environment,
  type EnvironmentModuleNode,
  type Plugin,
  type ViteDevServer
} from 'vite'

import { loaderSite } from '../loaderContext.js'
import type { SiteConfig } from '../siteConfig.js'
import type { Awaitable } from '../shared.js'
import { glob, normalizeGlob, type GlobOptions } from '../utils/glob.js'

const loaderMatch = /\.data\.m?(j|t)s($|\?)/

interface LoaderRegistry {
  server: ViteDevServer
  modules: Record<string, (Required<Omit<LoaderModule, 'watch'>> & { watch: string[] }) | undefined>
  dependencies: Record<string, Set<string>>
}

// Client and SSR builds of the same site must share the pending module load.
const buildLoads = new WeakMap<SiteConfig, Map<string, Promise<string>>>()

export interface LoaderModule<T = any> {
  watch?: string[] | string
  load: (watchedFiles: string[]) => Awaitable<T>
  options?: { globOptions?: GlobOptions }
}

/**
 * Helper for defining loaders with type inference
 */
export function defineLoader<T>(loader: LoaderModule<T>): LoaderModule<T> {
  return loader
}

export function staticDataPlugin(site: SiteConfig): Plugin {
  // Vite can configure a replacement before retiring the previous server.
  // Keep each generation's callbacks and watchers with its own environments.
  const registrations = new WeakMap<Environment, LoaderRegistry>()
  return {
    name: 'vitepress:data',

    configureServer(server) {
      const registry: LoaderRegistry = {
        server,
        modules: Object.create(null),
        dependencies: Object.create(null)
      }
      for (const env of Object.values(server.environments)) registrations.set(env, registry)
    },

    closeBundle() {
      registrations.delete(this.environment)
    },

    load: {
      filter: { id: loaderMatch },
      handler(id) {
        const registry = registrations.get(this.environment)
        const load = () => loaderSite.run(site, () => loadData(id, registry))
        if (this.environment.config.command !== 'build') return load()
        let pending = buildLoads.get(site)
        if (!pending) buildLoads.set(site, (pending = new Map()))
        const cached = pending.get(id)
        if (cached) return cached
        const result = load()
        pending.set(id, result)
        return result
      }
    },

    hotUpdate({ file, modules: existingMods }) {
      if (this.environment.name !== 'client') return

      const registry = registrations.get(this.environment)
      if (!registry) return
      const { dependencies: depToLoaderModuleIdsMap, modules: idToLoaderModulesMap } = registry
      const modules: EnvironmentModuleNode[] = []
      const normalizedFile = normalizePath(file)

      // Trigger update if a dependency (including transitive ones) changed.
      if (normalizedFile in depToLoaderModuleIdsMap) {
        for (const id of Array.from(
          depToLoaderModuleIdsMap[normalizedFile] || []
        )) {
          delete idToLoaderModulesMap[id]
          const mod = this.environment.moduleGraph.getModuleById(id)
          if (mod) modules.push(mod)
        }
      }

      // Also check if the file matches any custom watch patterns.
      for (const id in idToLoaderModulesMap) {
        const loader = idToLoaderModulesMap[id]
        if (
          loader?.watch?.length &&
          pm(loader.watch, loader.options.globOptions)(normalizedFile)
        ) {
          const mod = this.environment.moduleGraph.getModuleById(id)
          if (mod) modules.push(mod)
        }
      }

      return modules.length ? [...existingMods, ...modules] : undefined
    }
  }
}

async function loadData(id: string, registry?: LoaderRegistry): Promise<string> {
  const base = path.dirname(id)
  let watch: LoaderModule['watch']
  let load: LoaderModule['load']
  let options: LoaderModule['options']

  const existing = registry?.modules[id]
  if (existing) {
    ;({ watch, load, options } = existing)
  } else {
    // use vite's load config util as a way to load Node.js file with
    // TS & native ESM support
    const res = await loadConfigFromFile({} as any, id.replace(/\?.*$/, ''))

    // record deps for hmr
    if (registry && res) {
      const depToLoaderModuleIdsMap = registry.dependencies
      for (const dep of res.dependencies) {
        const depPath = normalizePath(path.resolve(dep))
        if (!depToLoaderModuleIdsMap[depPath]) {
          depToLoaderModuleIdsMap[depPath] = new Set()
        }
        depToLoaderModuleIdsMap[depPath].add(id)
      }
    }

    const loaderModule = res?.config as LoaderModule
    watch = normalizeGlob(loaderModule.watch, base)
    load = loaderModule.load
    options = loaderModule.options || {}

    // Vite only watches the site root by default. Watch the glob bases too,
    // so external files (including newly created ones) can trigger HMR.
    registry?.server.watcher.add(
      watch
        .filter((pattern) => !pattern.startsWith('!'))
        .map((pattern) => pm.scan(pattern).base)
    )
  }

  // load the data
  const watchedFiles = await glob(watch, {
    absolute: true,
    ...options.globOptions
  })
  const data = await load(watchedFiles)

  // record loader module for HMR
  if (registry) registry.modules[id] = { watch, load, options }

  return `export const data = JSON.parse(${JSON.stringify(JSON.stringify(data))})`
}
