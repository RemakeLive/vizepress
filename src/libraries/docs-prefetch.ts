export type Priority = 'low' | 'high'
type Request = (url: string, signal: AbortSignal, priority: Priority) => Promise<void>

// Keep only successful URLs. The HTTP cache owns the response bytes.
export function createPrefetchQueue(request: Request, capacity = 32, concurrency = 2) {
  if (
    !Number.isSafeInteger(capacity) ||
    capacity < 1 ||
    !Number.isSafeInteger(concurrency) ||
    concurrency < 1
  )
    throw Error('Invalid prefetch limits')
  const recent = new Set<string>()
  const active = new Map<string, AbortController>()
  const pending = new Map<string, Priority>()
  const touch = (url: string) => {
    recent.delete(url)
    recent.add(url)
    if (recent.size > capacity) recent.delete(recent.values().next().value!)
  }
  function pump() {
    while (active.size < concurrency && pending.size) {
      const [url, priority] =
        [...pending].find(([, p]) => p === 'high') ?? pending.entries().next().value!
      pending.delete(url)
      const controller = new AbortController()
      active.set(url, controller)
      void Promise.resolve()
        .then(() => request(url, controller.signal, priority))
        .then(() => {
          if (!controller.signal.aborted) touch(url)
        })
        .catch(() => {})
        .finally(() => {
          if (active.get(url) === controller) active.delete(url)
          pump()
        })
    }
  }
  function cancel(url: string) {
    pending.delete(url)
    active.get(url)?.abort()
    active.delete(url)
  }
  return {
    add(url: string, priority: Priority = 'low') {
      if (recent.has(url)) return touch(url)
      if (active.has(url)) return
      if (!pending.has(url) || priority === 'high') pending.set(url, priority)
      pump()
    },
    cancel(url: string) {
      cancel(url)
      pump()
    },
    clear() {
      pending.clear()
      for (const url of active.keys()) cancel(url)
    },
    visited(url: string) {
      cancel(url)
      touch(url)
      pump()
    },
  }
}
