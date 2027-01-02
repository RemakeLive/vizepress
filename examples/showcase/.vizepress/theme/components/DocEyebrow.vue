<script setup lang="ts">
import { useData, useRoute, withBase } from '@remakelive/vizepress'
import { computed } from 'vue'

interface SidebarNode {
  text?: string
  link?: string
  items?: SidebarNode[]
}

const { theme, frontmatter } = useData()
const route = useRoute()

function sectionForPath(
  nodes: SidebarNode[] | undefined,
  path: string,
): string | undefined {
  if (!nodes) return undefined
  for (const node of nodes) {
    if (node.items?.some((child) => child.link && withBase(child.link) === path))
      return node.text
    const nested = sectionForPath(node.items, path)
    if (nested) return nested
  }
  return undefined
}

// Only real doc pages get the kicker: the home page sets a different layout,
// and a page outside the sidebar has no section to show.
const section = computed(() => {
  const layout = frontmatter.value.layout
  if (layout !== undefined && layout !== 'doc') return undefined
  const sidebar = theme.value.sidebar
  if (!Array.isArray(sidebar)) return undefined
  return sectionForPath(sidebar as SidebarNode[], route.path)
})
</script>

<template>
  <p v-if="section" class="DocEyebrow">
    <span class="DocEyebrow-dot" aria-hidden="true" />
    {{ section }}
  </p>
</template>

<style scoped>
.DocEyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 0 0.85rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--vp-landing-accent-text);
}

.DocEyebrow-dot {
  flex: none;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background-color: currentColor;
}
</style>
