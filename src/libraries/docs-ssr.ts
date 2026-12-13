import { Worker } from 'node:worker_threads'
import { availableParallelism } from 'node:os'

export interface RenderedPage {
  content: string
  vpIcons: Set<string>
  teleports?: Record<string, string>
}
interface Job {
  route: string
  resolve: (result: RenderedPage) => void
  reject: (error: unknown) => void
}

export function renderPool(
  entry: string,
  size: number,
  fallback: (route: string) => Promise<RenderedPage>,
) {
  const limit = Number.isSafeInteger(size) ? Math.min(availableParallelism(), 8, size) : 0
  const queue: Job[] = []
  const batches = new Map<Worker, Job[]>()
  let disabled = limit < 1
  let closed = false
  function retry(jobs: Job[]) {
    for (const job of jobs)
      Promise.resolve()
        .then(() => fallback(job.route))
        .then(job.resolve, job.reject)
  }
  function start() {
    const worker = new Worker(new URL('./ssr-worker.js', import.meta.url), {
      workerData: entry,
    })
    batches.set(worker, [])
    function fail() {
      const batch = batches.get(worker)
      if (!batch) return
      batches.delete(worker)
      disabled = true
      retry([...batch, ...queue.splice(0)])
      void worker.terminate()
    }
    worker.on('error', fail).on('exit', fail)
    worker.on('message', (results: RenderedPage[] | null) => {
      const batch = batches.get(worker)
      if (!batch || !results || results.length !== batch.length) return fail()
      batch.forEach((job, i) => job.resolve(results[i]))
      batches.set(worker, [])
      pump()
    })
    return worker
  }
  function pump() {
    if (disabled) return retry(queue.splice(0))
    while (queue.length) {
      let worker = [...batches].find(([, batch]) => !batch.length)?.[0]
      if (!worker) {
        if (batches.size >= limit) return
        try {
          worker = start()
        } catch {
          disabled = true
          return retry(queue.splice(0))
        }
      }
      const batch = queue.splice(0, 4)
      batches.set(worker, batch)
      worker.postMessage(batch.map((job) => job.route))
    }
  }
  return {
    render(route: string): Promise<RenderedPage> {
      if (closed) return Promise.reject(Error('Pool closed'))
      if (disabled) return fallback(route)
      return new Promise((resolve, reject) => {
        queue.push({ route, resolve, reject })
        if (queue.length === 1) queueMicrotask(pump)
      })
    },
    get degraded() {
      return disabled && limit > 0
    },
    async close() {
      closed = true
      const jobs = queue.splice(0)
      const workers = [...batches.keys()]
      for (const batch of batches.values()) jobs.push(...batch)
      batches.clear()
      for (const job of jobs) job.reject(Error('Pool closed'))
      await Promise.all(workers.map((worker) => worker.terminate()))
    },
  }
}
