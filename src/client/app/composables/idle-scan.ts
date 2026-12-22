// A scheduled scan may outlive its route even on browsers without idle cancellation.
export function idleScan<T>(schedule: (callback: () => void) => unknown) {
  let generation = 0
  const invalidate = () => { generation++ }
  function queue(observer: T, scan: (observer: T) => void) {
    const current = ++generation
    schedule(() => {
      if (current === generation) scan(observer)
    })
  }
  return { queue, invalidate }
}
