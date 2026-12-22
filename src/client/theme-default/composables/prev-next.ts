import { computed } from 'vue'

import { getFlatSideBarLinks, getSidebar } from '../support/sidebar.js'
import { resolvePrevNext } from '../support/prev-next.js'
import { useData } from './data.js'

export function usePrevNext() {
  const { theme, page, frontmatter } = useData()

  return computed(() =>
    resolvePrevNext({
      links: getFlatSideBarLinks(
        getSidebar(theme.value.sidebar, page.value.relativePath)
      ),
      relativePath: page.value.relativePath,
      themeDocFooter: theme.value.docFooter,
      frontmatterPrev: frontmatter.value.prev,
      frontmatterNext: frontmatter.value.next
    })
  )
}
