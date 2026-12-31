<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import { exportsSpecimen } from '../landing'

const content = exportsSpecimen
const files = content.files
const active = ref(0)
const paused = ref(false)
const tabElements: (HTMLButtonElement | null)[] = []
let timer: ReturnType<typeof setInterval> | undefined

const activeFile = computed(() => files[active.value] ?? files[0])

function stop() {
  if (timer) {
    clearInterval(timer)
    timer = undefined
  }
}

function start() {
  stop()
  if (
    paused.value ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return
  timer = setInterval(() => {
    active.value = (active.value + 1) % files.length
  }, 5000)
}

function select(index: number) {
  active.value = index
  paused.value = true
  stop()
}

function pause() {
  paused.value = true
  stop()
}

function resumeOnFocusOut(event: FocusEvent) {
  if (
    event.currentTarget instanceof HTMLElement &&
    event.relatedTarget instanceof Node &&
    event.currentTarget.contains(event.relatedTarget)
  )
    return
  paused.value = false
  start()
}

function setTabElement(element: unknown, index: number) {
  if (element instanceof HTMLButtonElement) tabElements[index] = element
}

function onTabKeydown(event: KeyboardEvent, index: number) {
  let next: number | undefined
  if (event.key === 'ArrowRight') next = (index + 1) % files.length
  else if (event.key === 'ArrowLeft')
    next = (index - 1 + files.length) % files.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = files.length - 1
  if (next === undefined) return
  event.preventDefault()
  select(next)
  tabElements[next]?.focus()
}

onMounted(() => {
  start()
})

onBeforeUnmount(stop)
</script>

<template>
  <div
    class="SpecimenExports"
    @mouseenter="stop"
    @mouseleave="start"
    @focusin="pause"
    @focusout="resumeOnFocusOut"
  >
    <div
      id="exports-slide-panel"
      class="SpecimenExports-slide"
      role="tabpanel"
      :aria-labelledby="`exports-slide-tab-${active}`"
    >
      <div class="SpecimenExports-bar">
        <code class="SpecimenExports-name">{{ activeFile.name }}</code>
        <span class="SpecimenExports-note">{{ activeFile.note }}</span>
      </div>
      <pre class="SpecimenExports-code"><code>{{ activeFile.code }}</code></pre>
    </div>

    <div
      class="SpecimenExports-tabs"
      role="tablist"
      aria-label="Exported files"
      aria-orientation="horizontal"
    >
      <button
        v-for="(file, index) in files"
        :id="`exports-slide-tab-${index}`"
        :key="file.name"
        :ref="element => setTabElement(element, index)"
        type="button"
        role="tab"
        class="SpecimenExports-tab"
        :class="{ 'SpecimenExports-tab--active': index === active }"
        :aria-selected="index === active"
        :tabindex="index === active ? 0 : -1"
        aria-controls="exports-slide-panel"
        @click="select(index)"
        @keydown="onTabKeydown($event, index)"
      >
        {{ file.name }}
      </button>
    </div>

    <p class="SpecimenExports-caption">{{ content.note }}</p>
  </div>
</template>

<style scoped>
.SpecimenExports {
  min-width: 0;
}

.SpecimenExports-slide {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-stage-code);
  color: var(--vp-stage-text);
  box-shadow: var(--vp-landing-shadow);
}

.SpecimenExports-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.3rem 0.75rem;
  padding-block: 0.55rem;
  padding-inline: 0.9rem;
  border-bottom: 1px solid var(--vp-stage-border);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--vp-stage-muted);
}

.SpecimenExports-name {
  font-family: inherit;
  font-size: inherit;
  font-weight: 600;
  color: var(--vp-stage-text);
  overflow-wrap: anywhere;
}

.SpecimenExports-note {
  overflow-wrap: anywhere;
}

.SpecimenExports-code {
  margin: 0;
  padding-block: 0.85rem 0.95rem;
  padding-inline: 0.9rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.78rem;
  font-weight: 500;
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.SpecimenExports-code code {
  padding: 0;
  border: 0;
  background-color: transparent;
  font-family: inherit;
  font-size: inherit;
  color: inherit;
}

.SpecimenExports-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-top: 0.75rem;
}

.SpecimenExports-tab {
  min-height: 1.9rem;
  padding-block: 0.25rem;
  padding-inline: 0.55rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius-sm);
  background-color: var(--vp-landing-surface);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--vp-landing-text-muted);
  cursor: pointer;
  transition:
    border-color 0.18s,
    background-color 0.18s,
    color 0.18s;
}

.SpecimenExports-tab:hover {
  border-color: var(--vp-landing-accent-border);
  color: var(--vp-landing-accent-text);
}

.SpecimenExports-tab--active {
  border-color: var(--vp-landing-accent-border);
  background-color: var(--vp-landing-accent-soft);
  color: var(--vp-landing-accent-text);
}

.SpecimenExports-tab:focus-visible {
  outline: 2px solid var(--vp-landing-focus);
  outline-offset: 2px;
}

.SpecimenExports-caption {
  margin: 0.75rem 0 0;
  max-inline-size: 52ch;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

@media (prefers-reduced-motion: reduce) {
  .SpecimenExports-tab {
    transition: none;
  }
}
</style>
