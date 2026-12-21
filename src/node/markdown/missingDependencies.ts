import { existsSync, type Stats } from 'node:fs'
import { stat } from 'node:fs/promises'

interface Pending {
  owners: Set<string>
  timer: NodeJS.Timeout
}

// Vite treats addWatchFile entries as imports in dev. Until a file exists,
// share a creation watch between the pages and search entries that need it.
export function missingDependencies(onCreate: (file: string, stats: Stats) => void) {
  const pending = new Map<string, Pending>()
  const byOwner = new Map<string, Set<string>>()

  function release(owner: string) {
    for (const file of byOwner.get(owner) ?? []) {
      const entry = pending.get(file)
      if (entry && entry.owners.delete(owner) && !entry.owners.size) {
        clearTimeout(entry.timer)
        pending.delete(file)
      }
    }
    byOwner.delete(owner)
  }

  function start(file: string) {
    // Check current state on every tick, including the first. A file created
    // during registration must not become an unnoticed watcher baseline.
    async function check() {
      const stats = await stat(file).catch(() => undefined)
      if (pending.get(file) !== entry) return
      if (!stats?.isFile()) {
        entry.timer = setTimeout(check, 500).unref()
        return
      }
      pending.delete(file)
      for (const owner of entry.owners) {
        const files = byOwner.get(owner)!
        files.delete(file)
        if (!files.size) byOwner.delete(owner)
      }
      onCreate(file, stats)
    }
    const entry: Pending = {
      owners: new Set(),
      timer: setTimeout(check, 500).unref()
    }
    pending.set(file, entry)
    return entry
  }

  return {
    update(owner: string, files: string[]) {
      release(owner)
      const missing = new Set<string>()
      const existing = files.filter((file) => {
        if (existsSync(file)) return true
        const entry = pending.get(file) ?? start(file)
        entry.owners.add(owner)
        missing.add(file)
        return false
      })
      if (missing.size) byOwner.set(owner, missing)
      return existing
    },
    release,
    close() {
      for (const entry of pending.values()) clearTimeout(entry.timer)
      pending.clear()
      byOwner.clear()
    }
  }
}
