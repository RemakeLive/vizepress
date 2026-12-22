import { test } from 'node:test'
import assert from 'node:assert/strict'
import { idleScan } from '../src/client/app/composables/idle-scan.ts'

test('only the latest mounted observer scans links', () => {
  const callbacks: Array<() => void> = []
  const calls: string[] = []
  const scans = idleScan<{ observe(): void }>((run) => callbacks.push(run))
  function mount(route: string) {
    const observer = { observe: () => calls.push(route) }
    scans.queue(observer, (current) => current.observe())
  }
  mount('previous')
  mount('active')
  callbacks[0]?.()
  assert.deepEqual(calls, [])
  callbacks[1]?.()
  assert.deepEqual(calls, ['active'])
  mount('unmounted')
  scans.invalidate()
  callbacks[2]?.()
  assert.deepEqual(calls, ['active'])
})
