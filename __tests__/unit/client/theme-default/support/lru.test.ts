import { LRUCache } from 'client/theme-default/support/lru'

describe('LRUCache capacity', () => {
  test('stores nothing at zero capacity instead of keeping one entry', () => {
    const cache = new LRUCache<string, number>(0)
    cache.set('a', 1)
    cache.set('b', 2)
    expect(cache.get('a')).toBeUndefined()
    expect(cache.get('b')).toBeUndefined()
    expect(cache.first()).toBeUndefined()
  })

  test('stores nothing at negative capacity', () => {
    const cache = new LRUCache<string, number>(-1)
    cache.set('a', 1)
    expect(cache.get('a')).toBeUndefined()
    expect(cache.first()).toBeUndefined()
  })

  test('still evicts the oldest entry at a positive capacity', () => {
    const cache = new LRUCache<string, number>(2)
    cache.set('a', 1)
    cache.set('b', 2)
    cache.set('c', 3)
    expect(cache.get('a')).toBeUndefined()
    expect(cache.get('b')).toBe(2)
    expect(cache.get('c')).toBe(3)
  })
})
