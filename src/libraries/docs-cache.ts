import { hash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readFile, mkdir, rename, writeFile, rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { accelerators } from './binding.ts'
import { DependencyGraph } from './docs-graph.ts'

type Stamps = Record<string, string | null>
type ResolveDependency = (file: string, owners: ReadonlySet<string>) => string | undefined
interface Entry {
  key: string
  payload: Buffer
  files: string[]
}
interface Snapshot {
  version: string
  entries: Map<string, Entry>
  stamps: Stamps
}
const digest = (data: Buffer) => hash('sha256', data, 'hex')

function stamps(files: string[]): Stamps {
  const native = accelerators()
  if (native) return JSON.parse(native.snapshot(files))
  return Object.fromEntries(
    files.map((file) => {
      try {
        return [file, digest(readFileSync(file))]
      } catch {
        return [file, null]
      }
    }),
  )
}

// One checkpoint per site. Only entries observed in this build survive.
export class BuildCache {
  private entries = new Map<string, Entry>()
  private used = new Set<string>()
  private readonly file: string
  private readonly version: string
  private changed = true
  private readonly resolveDependency: ResolveDependency | undefined
  private constructor(file: string, version: string, resolveDependency?: ResolveDependency) {
    this.resolveDependency = resolveDependency
    this.file = file
    this.version = version
  }
  private dependencies(entries: Map<string, Entry>): Stamps {
    // Derive the input list from the entries, never from stored fingerprints.
    const owners = new Map<string, Set<string>>()
    for (const [id, entry] of entries) {
      for (const file of entry.files) {
        let ids = owners.get(file)
        if (!ids) owners.set(file, (ids = new Set()))
        ids.add(id)
      }
    }
    const resolve = this.resolveDependency
    if (!resolve) return stamps([...owners.keys()])
    const checked = new Map<string, string>()
    for (const [file, ids] of owners) {
      const path = resolve(file, ids)
      if (path) checked.set(file, path)
    }
    // Only approved destinations reach either snapshot implementation.
    const values = stamps([...new Set(checked.values())])
    return Object.fromEntries(
      [...owners.keys()].map((file) => {
        const path = checked.get(file)
        return [file, path && values[path] ? JSON.stringify([path, values[path]]) : null]
      }),
    )
  }
  static async open(
    file: string,
    version: string,
    globals: string[] = [],
    resolveDependency?: ResolveDependency,
  ) {
    const cache = new BuildCache(
      file,
      version + JSON.stringify(stamps(globals)),
      resolveDependency,
    )
    try {
      const raw = await readFile(file)
      const body = raw.subarray(64)
      if (digest(body) !== raw.subarray(0, 64).toString()) return cache
      const previous: Snapshot = deserialize(body)
      if (previous.version !== cache.version) return cache
      const graph = new DependencyGraph()
      for (const [id, entry] of previous.entries) graph.track(id, entry.files)
      const current = cache.dependencies(previous.entries)
      const files = Object.keys(current)
      const dirty = graph.affected(
        files.filter((f) => current[f] === null || current[f] !== previous.stamps[f]),
      )
      for (const id of dirty) previous.entries.delete(id)
      cache.entries = previous.entries
      cache.changed = dirty.size > 0
    } catch {
      /* Absent, incomplete or incompatible checkpoint. */
    }
    return cache
  }
  get<T>(id: string, key: string): T | undefined {
    const entry = this.entries.get(id)
    if (!entry || entry.key !== key) return
    try {
      const value: T = deserialize(entry.payload)
      this.used.add(id)
      return value
    } catch {
      this.entries.delete(id)
    }
  }
  set<T>(id: string, key: string, value: T, files: string[] = []) {
    this.changed = true
    try {
      this.entries.set(id, { key, payload: serialize(value), files: [...files] })
      this.used.add(id)
    } catch {
      this.entries.delete(id)
    }
  }
  retain(prefix: string) {
    for (const id of this.entries.keys()) if (id.startsWith(prefix)) this.used.add(id)
  }
  async save() {
    if (!this.changed && this.used.size === this.entries.size) return true
    const tmp = this.file + '.' + randomUUID()
    try {
      for (const id of this.entries.keys()) {
        if (!this.used.has(id)) this.entries.delete(id)
      }
      const data = serialize({
        version: this.version,
        entries: this.entries,
        stamps: this.dependencies(this.entries),
      } satisfies Snapshot)
      await mkdir(dirname(this.file), { recursive: true })
      await writeFile(tmp, Buffer.concat([Buffer.from(digest(data)), data]), {
        mode: 0o600,
      })
      await rename(tmp, this.file)
      return true
    } catch {
      await rm(tmp, { force: true }).catch(() => {})
      return false
    }
  }
}
