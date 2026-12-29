<script setup lang="ts">
import { nextTick, ref } from 'vue'

import { codeGroupTabs as tabs } from './proposalContent'

const activeIndex = ref(0)
const tabButtons = ref<HTMLButtonElement[]>([])

async function selectTab(index: number) {
  activeIndex.value = index
  await nextTick()
  tabButtons.value[index]?.focus()
}

function onKeydown(event: Event, index: number) {
  if (!(event instanceof KeyboardEvent)) return
  const last = tabs.length - 1
  let next: number | undefined

  switch (event.key) {
    case 'ArrowRight':
      next = index === last ? 0 : index + 1
      break
    case 'ArrowLeft':
      next = index === 0 ? last : index - 1
      break
    case 'Home':
      next = 0
      break
    case 'End':
      next = last
      break
  }

  if (next === undefined) return
  event.preventDefault()
  void selectTab(next)
}
</script>

<template>
  <div class="ProposalCodeGroup">
    <div
      class="ProposalCodeGroup-tabs"
      role="tablist"
      aria-label="Build command examples"
    >
      <button
        v-for="(tab, index) in tabs"
        :id="`proposal-code-tab-${tab.id}`"
        :key="tab.id"
        ref="tabButtons"
        type="button"
        role="tab"
        class="ProposalCodeGroup-tab"
        :class="{ 'is-active': activeIndex === index }"
        :aria-selected="activeIndex === index"
        :aria-controls="`proposal-code-panel-${tab.id}`"
        :tabindex="activeIndex === index ? 0 : -1"
        @click="selectTab(index)"
        @keydown="onKeydown($event, index)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div
      v-for="(tab, index) in tabs"
      v-show="activeIndex === index"
      :id="`proposal-code-panel-${tab.id}`"
      :key="tab.id"
      class="ProposalCodeGroup-panel"
      role="tabpanel"
      :aria-labelledby="`proposal-code-tab-${tab.id}`"
    >
      <pre><code>{{ tab.code }}</code></pre>
    </div>
  </div>
</template>

<style scoped>
.ProposalCodeGroup {
  min-width: 0;
}

.ProposalCodeGroup-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  padding-bottom: 0.55rem;
  border-bottom: 1px solid var(--vp-stage-border);
}

.ProposalCodeGroup-tab {
  padding: 0.15rem 0.05rem 0.35rem;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  font-family: var(--vp-font-family-base);
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--vp-stage-muted);
  cursor: pointer;
  transition:
    color 0.18s,
    border-color 0.18s;
}

.ProposalCodeGroup-tab:hover {
  color: var(--vp-stage-text);
}

.ProposalCodeGroup-tab.is-active {
  border-bottom-color: var(--vp-stage-accent);
  color: var(--vp-stage-text);
}

.ProposalCodeGroup-tab:focus-visible {
  outline: 2px solid var(--vp-stage-focus);
  outline-offset: 2px;
}

.ProposalCodeGroup-panel {
  margin-top: 0.75rem;
  padding-block: 0.75rem 0.85rem;
  padding-inline: 0.85rem;
  overflow: hidden;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--vp-landing-radius-sm, 8px);
  background-color: var(--vp-stage-code);
}

.ProposalCodeGroup-panel pre {
  margin: 0;
  color: var(--vp-stage-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.78rem;
  font-weight: 500;
  line-height: 1.85;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.ProposalCodeGroup-panel code {
  font-family: inherit;
  font-size: inherit;
  color: inherit;
}

@media (prefers-reduced-motion: reduce) {
  .ProposalCodeGroup-tab {
    transition: none;
  }
}
</style>
