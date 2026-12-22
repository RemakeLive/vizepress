import { isActive, normalize } from '../../shared.js'
import type { SidebarLink } from './sidebar.js'
import { uniqBy } from './utils.js'

export interface PrevNextLink {
  text?: string
  link?: string
  target?: string
  rel?: string
}

type FooterOverride =
  | string
  | boolean
  | { text?: string | null; link?: string | null; target?: string; rel?: string }
  | null
  | undefined

function overrideField(
  override: FooterOverride,
  field: 'text' | 'link' | 'target' | 'rel'
): string | undefined {
  if (typeof override === 'string') return field === 'text' ? override : undefined
  // `null` (e.g. an empty YAML value) and booleans carry no fields; the
  // sidebar candidates below remain the fallback
  if (override && typeof override === 'object') {
    return override[field] ?? undefined
  }
  return undefined
}

function buildLink(
  override: FooterOverride,
  candidate: SidebarLink | undefined
): PrevNextLink {
  return {
    text:
      overrideField(override, 'text') ??
      candidate?.docFooterText ??
      candidate?.text,
    link: overrideField(override, 'link') ?? candidate?.link,
    target: overrideField(override, 'target') ?? candidate?.target,
    rel: overrideField(override, 'rel') ?? candidate?.rel
  }
}

export function resolvePrevNext(options: {
  links: SidebarLink[]
  relativePath: string
  themeDocFooter?: { prev?: string | boolean | null; next?: string | boolean | null }
  frontmatterPrev?: FooterOverride
  frontmatterNext?: FooterOverride
}): { prev?: PrevNextLink; next?: PrevNextLink } {
  const { links, relativePath, themeDocFooter, frontmatterPrev, frontmatterNext } =
    options

  // ignore inner-page links with hashes
  const candidates = uniqBy(links, (link) => normalize(link.link))

  const index = candidates.findIndex((link) =>
    isActive(relativePath, '', link.link, false, true)
  )
  // a page that isn't listed in the sidebar has no sidebar neighbours;
  // index -1 must not fall through to the first candidate as `next`
  const prevCandidate = index > 0 ? candidates[index - 1] : undefined
  const nextCandidate =
    index >= 0 && index < candidates.length - 1
      ? candidates[index + 1]
      : undefined

  const hidePrev =
    (themeDocFooter?.prev === false && !frontmatterPrev) ||
    frontmatterPrev === false
  const hideNext =
    (themeDocFooter?.next === false && !frontmatterNext) ||
    frontmatterNext === false

  return {
    prev: hidePrev ? undefined : buildLink(frontmatterPrev, prevCandidate),
    next: hideNext ? undefined : buildLink(frontmatterNext, nextCandidate)
  }
}
