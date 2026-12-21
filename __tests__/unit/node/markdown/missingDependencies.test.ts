import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { missingDependencies } from 'node/markdown/missingDependencies'
import { vi } from 'vitest'

describe('missing Markdown dependencies', () => {
  let root: string
  const created = vi.fn()
  let watches: ReturnType<typeof missingDependencies>

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'markdown-watches-'))
    created.mockClear()
    watches = missingDependencies(created)
  })

  afterEach(async () => {
    watches.close()
    vi.useRealTimers()
    await rm(root, { recursive: true, force: true })
  })

  test('replacing a page or search entry drops only its own pending files', () => {
    vi.useFakeTimers()
    const shared = join(root, 'shared.md')
    const old = join(root, 'old.ts')
    watches.update('page:index', [old, shared, shared])
    watches.update('search:index', [shared])
    expect(vi.getTimerCount()).toBe(2)
    watches.update('page:index', [])
    expect(vi.getTimerCount()).toBe(1)
    watches.update('search:index', [])
    expect(vi.getTimerCount()).toBe(0)
    watches.update('page:next', [old])
    watches.release('page:next')
    expect(vi.getTimerCount()).toBe(0)
    watches.update('page:index', [shared])
    watches.close()
    expect(vi.getTimerCount()).toBe(0)
  })

  test('detects immediate creation even if a shared owner was removed', async () => {
    const file = join(root, 'generated.md')
    expect(watches.update('page:index', [file])).toEqual([])
    expect(watches.update('search:index', [file])).toEqual([])
    watches.release('search:index')
    await writeFile(file, 'Ready')
    await vi.waitFor(() => expect(created).toHaveBeenCalledTimes(1), { timeout: 3000 })
    expect(created.mock.calls[0][0]).toBe(file)
    expect(watches.update('page:index', [file])).toEqual([file])
  })
})
