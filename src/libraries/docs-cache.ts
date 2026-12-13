import { hash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readFile, mkdir, rename, writeFile, rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { accelerators } from './binding.ts'
import { DependencyGraph } from './docs-graph.ts'

type Stamps = Record<string, string | null>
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
  private constructor(file: string, version: string) {
    this.file = file
    this.version = version
  }
  static async open(file: string, version: string, globals: string[] = []) {
    const cache = new BuildCache(file, version + JSON.stringify(stamps(globals)))
    try {
      const raw = await readFile(file)
      const body = raw.subarray(64)
      if (digest(body) !== raw.subarray(0, 64).toString()) return cache
      const previous: Snapshot = deserialize(body)
      if (previous.version !== cache.version) return cache
      const graph = new DependencyGraph()
      for (const [id, entry] of previous.entries) graph.track(id, entry.files)
      const files = Object.keys(previous.stamps)
      const current = stamps(files)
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
      const files = new Set<string>()
      for (const [id, entry] of this.entries) {
        if (!this.used.has(id)) this.entries.delete(id)
        else for (const f of entry.files) files.add(f)
      }
      const data = serialize({
        version: this.version,
        entries: this.entries,
        stamps: stamps([...files]),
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
