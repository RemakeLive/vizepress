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

const loaderFileLabel = (id: string) => id.replace(/\?.*$/, '')

// Fail with the loader file named, instead of a bare TypeError from
// dereferencing whatever the file happened to export (or nothing at all).
export function validateLoaderModule(id: string, loaderModule: unknown): LoaderModule {
  const file = loaderFileLabel(id)
  if (!loaderModule || typeof loaderModule !== 'object') {
    throw new Error(
      `Invalid data loader ${file}: expected a default export object with a \`load\` function.`
    )
  }
  const { watch, load, options } = loaderModule as LoaderModule
  if (typeof load !== 'function') {
    throw new Error(
      `Invalid data loader ${file}: \`load\` must be a function, got ${load === null ? 'null' : typeof load}.`
    )
  }
  if (
    watch !== undefined &&
    typeof watch !== 'string' &&
    !(Array.isArray(watch) && watch.every((pattern) => typeof pattern === 'string'))
  ) {
    throw new Error(
      `Invalid data loader ${file}: \`watch\` must be a string or an array of strings.`
    )
  }
  if (
    options !== undefined &&
    (typeof options !== 'object' || options === null || Array.isArray(options))
  ) {
    throw new Error(`Invalid data loader ${file}: \`options\` must be an object.`)
  }
  return loaderModule as LoaderModule
}

function loaderError(id: string, phase: string, cause: unknown): Error {
  const detail = cause instanceof Error ? cause.message : String(cause)
  return new Error(
    `Data loader ${loaderFileLabel(id)} failed to ${phase}: ${detail}`,
    { cause }
  )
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
    let res: Awaited<ReturnType<typeof loadConfigFromFile>>
    try {
      res = await loadConfigFromFile({} as any, loaderFileLabel(id))
    } catch (cause) {
      throw loaderError(id, 'load', cause)
    }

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

    const loaderModule = validateLoaderModule(id, res?.config)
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
  let data: unknown
  try {
    const watchedFiles = await glob(watch, {
      absolute: true,
      ...options.globOptions
    })
    data = await load(watchedFiles)
  } catch (cause) {
    throw loaderError(id, 'run `load()`', cause)
  }

  // record loader module for HMR
  if (registry) registry.modules[id] = { watch, load, options }

  try {
    const serialized = JSON.stringify(data)
    if (serialized === undefined) {
      throw new Error('`load()` returned undefined, which is not JSON-serializable.')
    }
    return `export const data = JSON.parse(${JSON.stringify(serialized)})`
  } catch (cause) {
    throw loaderError(id, 'serialize its result to JSON', cause)
  }
}
