import { useMediaQuery, useMounted } from '@vueuse/core'
import { computed } from 'vue'
import { useLayout } from './layout.js'

export function useAside() {
  const { hasSidebar } = useLayout()
  const mounted = useMounted()
  const wide = useMediaQuery('(min-width: 1280px)')
  const medium = useMediaQuery('(min-width: 960px)')

  // Keep the initial client render consistent with the server without a viewport.
  const isAsideEnabled = computed(
    () => mounted.value && (hasSidebar.value ? wide.value : medium.value)
  )

  return { isAsideEnabled }
}
