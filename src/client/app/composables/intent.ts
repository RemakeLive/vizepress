import { watch, onMounted, onUnmounted, type ComputedRef } from 'vue'
import { createPrefetchQueue } from '../../../libraries/docs-prefetch.ts'
import { getRoutableLinkUrl, useRoute } from '../router.js'
import { pathToFile } from '../utils.js'

export function useIntent(weak: ComputedRef<boolean>) {
  const route = useRoute()
  const queue = createPrefetchQueue(async (url, signal, priority) => {
    const response = await fetch(url, {
      signal,
      priority,
      mode: 'cors',
      credentials: 'same-origin',
      cache: 'force-cache',
    })
    if (!response.ok) throw Error('Preload failed')
    await response.arrayBuffer()
  })
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: string | undefined
  function reset() {
    clearTimeout(timer)
    pending = undefined
    queue.clear()
  }
  function handle(event: Event) {
    const el = event.target
    if (!(el instanceof Element)) return
    const link = el.closest('a')
    if (!link) return
    if (
      (event instanceof MouseEvent || event instanceof FocusEvent) &&
      event.relatedTarget instanceof Node &&
      link.contains(event.relatedTarget)
    )
      return
    const target = getRoutableLinkUrl(link)
    if (!target || target.pathname === location.pathname) return
    const file = pathToFile(target.pathname)
    if (!file) return
    if (event.type === 'pointerout' || event.type === 'focusout') {
      if (pending === file) clearTimeout(timer)
      queue.cancel(file)
      return
    }
    if (weak.value || document.hidden) return
    clearTimeout(timer)
    pending = file
    if (event.type === 'pointerover') timer = setTimeout(() => queue.add(file, 'low'), 80)
    else queue.add(file, 'high')
  }
  const events = ['pointerover', 'pointerout', 'focusin', 'focusout', 'pointerdown']
  onMounted(() => {
    for (const event of events)
      document.addEventListener(event, handle, { passive: true })
    document.addEventListener('visibilitychange', reset)
  })
  watch(weak, (value) => {
    if (value) reset()
  })
  watch(
    () => route.path,
    () => {
      reset()
      const path = pathToFile(location.pathname)
      if (path) queue.visited(path)
    },
  )
  onUnmounted(() => {
    reset()
    for (const event of events) document.removeEventListener(event, handle)
    document.removeEventListener('visibilitychange', reset)
  })
}
