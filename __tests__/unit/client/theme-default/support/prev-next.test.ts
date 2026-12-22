import { resolvePrevNext } from 'client/theme-default/support/prev-next'
import type { SidebarLink } from 'client/theme-default/support/sidebar'

const links: SidebarLink[] = [
  { text: 'One', link: '/one' },
  { text: 'Two', link: '/two', docFooterText: 'Second' },
  { text: 'Three', link: '/three' }
]

function resolve(overrides: Partial<Parameters<typeof resolvePrevNext>[0]> = {}) {
  return resolvePrevNext({
    links,
    relativePath: 'two.md',
    themeDocFooter: {},
    frontmatterPrev: undefined,
    frontmatterNext: undefined,
    ...overrides
  } as Parameters<typeof resolvePrevNext>[0])
}

describe('resolvePrevNext', () => {
  test('uses sidebar neighbours for a listed page', () => {
    const { prev, next } = resolve()
    expect(prev).toMatchObject({ text: 'One', link: '/one' })
    expect(next).toMatchObject({ text: 'Three', link: '/three' })
  })

  test('unlisted page gets no sidebar prev/next', () => {
    const { prev, next } = resolve({ relativePath: 'unlisted.md' })
    expect(prev?.link).toBeUndefined()
    // index -1 must not fall through to the first sidebar link
    expect(next?.link).toBeUndefined()
  })

  test('frontmatter overrides still apply to an unlisted page', () => {
    const { next } = resolve({
      relativePath: 'unlisted.md',
      frontmatterNext: { text: 'Custom', link: '/custom' }
    })
    expect(next).toEqual({
      text: 'Custom',
      link: '/custom',
      target: undefined,
      rel: undefined
    })
  })

  test('null frontmatter overrides fall back to sidebar neighbours', () => {
    const { prev, next } = resolve({
      frontmatterPrev: null,
      frontmatterNext: null
    })
    expect(prev).toMatchObject({ text: 'One', link: '/one' })
    expect(next).toMatchObject({ text: 'Three', link: '/three' })
  })

  test('null fields in an object override fall back per field', () => {
    const { prev } = resolve({
      frontmatterPrev: { text: null, link: null }
    })
    expect(prev).toMatchObject({ text: 'One', link: '/one' })
  })

  test('false hides, and theme false is overridden by frontmatter', () => {
    expect(resolve({ frontmatterPrev: false }).prev).toBeUndefined()
    expect(
      resolve({ themeDocFooter: { prev: false } }).prev
    ).toBeUndefined()
    expect(
      resolve({
        themeDocFooter: { prev: false },
        frontmatterPrev: 'Back'
      }).prev
    ).toMatchObject({ text: 'Back', link: '/one' })
  })
})
