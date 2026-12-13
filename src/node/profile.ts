import { writeFileSync } from 'node:fs'

const destination = process.env.VIZEDOCS_PROFILE
const spans = new Map<string, [number, number][]>()
const counters: Record<string, number> = {}
export function count(key: string, amount = 1) {
  if (destination) counters[key] = (counters[key] ?? 0) + amount
}

// Intervals from concurrent pages overlap. Collapse their union for each
// activity. Only sequential stages are additive across the critical path.
export function startSpan(key: string): () => void {
  if (!destination) return noop
  const start = performance.now()
  return () => {
    let intervals = spans.get(key)
    if (!intervals) spans.set(key, (intervals = []))
    intervals.push([start, performance.now()])
  }
}
function noop() {}
export async function measure<T>(key: string, work: () => Promise<T>): Promise<T> {
  const stop = startSpan(key)
  try {
    return await work()
  } finally {
    stop()
  }
}
export function flushProfile() {
  if (!destination) return
  const timings: Record<string, number> = {}
  for (const [key, intervals] of spans) {
    let total = 0
    let end = 0
    for (const [a, b] of intervals.sort(([a], [b]) => a - b)) {
      total += Math.max(0, b - Math.max(a, end))
      end = Math.max(end, b)
    }
    timings[key] = Math.round(total * 100) / 100
    counters[key + 'Calls'] = intervals.length
  }
  writeFileSync(
    destination,
    JSON.stringify({ timings, counters, peakKiB: process.resourceUsage().maxRSS }),
  )
  spans.clear()
  for (const key of Object.keys(counters)) delete counters[key]
}
