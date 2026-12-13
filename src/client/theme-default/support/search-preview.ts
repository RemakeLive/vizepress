import type { Fragment } from './native-search.js'

// Map matches on folded text back to original UTF-16 offsets, including
// combining accents and supplementary characters.
function fold(text: string) {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/\p{Script=Latin}/gu, (letter) =>
      letter.normalize('NFD').replace(/\p{M}/gu, ''),
    )
}

export function highlightText(
  text: string,
  terms: string[],
  limit = Infinity,
): Fragment[] {
  if (!text) return []
  const patterns = [...new Set(terms.map(fold).filter(Boolean))]
    .sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const chars = Array.from(text.normalize('NFC'))
  const positions: number[] = []
  let flat = ''
  for (const [i, char] of chars.entries()) {
    const token = fold(char)
    flat += token
    for (let j = 0; j < token.length; j++) positions.push(i)
  }
  positions.push(chars.length)
  const matches = patterns.length
    ? flat.matchAll(new RegExp(patterns.join('|'), 'gu'))
    : []
  const parts: Fragment[] = []
  let cursor = 0
  let end = Math.min(chars.length, limit)
  const plain = (value: string) => {
    if (value) parts.push({ value, marked: false })
  }
  for (const match of matches) {
    const start = positions[match.index]!
    const stop = positions[match.index + match[0].length]!
    if (!parts.length && start >= limit / 2) {
      cursor = Math.min(start - Math.floor(limit / 3), Math.max(0, chars.length - limit))
      end = Math.min(chars.length, cursor + limit)
      if (cursor) plain('…')
    }
    if (start >= end) break
    plain(chars.slice(cursor, start).join(''))
    parts.push({ value: chars.slice(start, Math.min(stop, end)).join(''), marked: true })
    cursor = stop
  }
  plain(chars.slice(cursor, end).join(''))
  if (end < chars.length) plain('…')
  return parts
}
