<script setup lang="ts">
import { onContentUpdated, useRoute, withBase } from '@remakelive/vizepress'
import DefaultTheme from '@remakelive/vizepress/theme'
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'

import DocEyebrow from './components/DocEyebrow.vue'
import SidebarNote from './components/SidebarNote.vue'

const route = useRoute()
let observer: MutationObserver | undefined
let skipLink: HTMLAnchorElement | null = null

// Keep the guide's original #local-search anchor unique without changing the
// shared theme or renaming the documentation URL.
function preserveDocumentationAnchor() {
  const searchControl = document.querySelector<HTMLElement>('.VPNavBarSearch')
  const heading = document.querySelector<HTMLElement>('.vp-doc h2#local-search')
  if (!searchControl) return
  if (heading && searchControl.hasAttribute('id')) {
    searchControl.removeAttribute('id')
  } else if (!heading && searchControl.id !== 'local-search') {
    searchControl.setAttribute('id', 'local-search')
  }
}

// Preserve the export's exact URL; the default normalizer treats .md as HTML.
function preserveMarkdownIndexLink() {
  const indexHref = withBase('/llms.md')
  const normalizedHref = withBase('/llms')
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    'a[target="_blank"]',
  )) {
    const url = new URL(link.href, window.location.href)
    if (url.origin !== window.location.origin) continue
    if (url.pathname === normalizedHref || url.pathname === indexHref) {
      if (link.getAttribute('href') !== indexHref) link.setAttribute('href', indexHref)
      if (link.getAttribute('data-allow-mismatch') !== 'attribute') {
        link.setAttribute('data-allow-mismatch', 'attribute')
      }
    }
  }
}

function preserveSiteLinks() {
  preserveDocumentationAnchor()
  preserveMarkdownIndexLink()
}

function focusContentAfterSkip() {
  requestAnimationFrame(() => {
    const content = document.getElementById('VPContent')
    if (!content) return
    if (!content.hasAttribute('tabindex')) content.setAttribute('tabindex', '-1')
    content.focus({ preventScroll: true })
  })
}

onMounted(() => {
  void nextTick(preserveSiteLinks)
  skipLink = document.querySelector<HTMLAnchorElement>('.VPSkipLink')
  skipLink?.addEventListener('click', focusContentAfterSkip)
  const app = document.getElementById('app')
  if (app) {
    observer = new MutationObserver(preserveSiteLinks)
    observer.observe(app, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['href', 'id'],
    })
  }
})
onBeforeUnmount(() => {
  observer?.disconnect()
  skipLink?.removeEventListener('click', focusContentAfterSkip)
})
watch(() => route.path, preserveSiteLinks, { flush: 'post' })
onContentUpdated(preserveSiteLinks)
</script>

<template>
  <DefaultTheme.Layout>
    <template #doc-before><DocEyebrow /></template>
    <template #sidebar-nav-after><SidebarNote /></template>
  </DefaultTheme.Layout>
</template>
