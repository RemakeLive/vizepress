<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

import { heroContent } from '../landing'

type CopyState = 'idle' | 'copied' | 'failed'

const install = heroContent.install
const state = ref<CopyState>('idle')
const codeEl = ref<HTMLElement | null>(null)
let resetTimer: ReturnType<typeof setTimeout> | undefined

const copyLabel = computed(
  () =>
    ({
      idle: install.copy.idle,
      copied: install.copy.copied,
      failed: install.copy.failed,
    })[state.value],
)

const liveMessage = computed(() =>
  state.value === 'idle' ? '' : copyLabel.value,
)

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to the selection-based fallback below.
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '0'
    area.style.left = '-9999px'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

function selectCommand() {
  const code = codeEl.value
  const selection = window.getSelection()
  if (!code || !selection) return
  const range = document.createRange()
  range.selectNodeContents(code)
  selection.removeAllRanges()
  selection.addRange(range)
}

async function copy() {
  const ok = await writeClipboard(install.command)
  state.value = ok ? 'copied' : 'failed'
  if (!ok) selectCommand()
  if (resetTimer) clearTimeout(resetTimer)
  resetTimer = setTimeout(
    () => {
      state.value = 'idle'
    },
    ok ? 2000 : 4000,
  )
}

onBeforeUnmount(() => {
  if (resetTimer) clearTimeout(resetTimer)
})
</script>

<template>
  <div class="InstallSnippet" role="group" :aria-label="install.ariaLabel">
    <div class="InstallSnippet-head">
      <span class="InstallSnippet-label">{{ install.label }}</span>
      <button
        type="button"
        class="InstallSnippet-copy"
        :data-state="state"
        @click="copy"
      >
        <span
          class="InstallSnippet-copyIcon"
          :class="{ 'InstallSnippet-copyIcon--copied': state === 'copied' }"
          aria-hidden="true"
        />
        {{ copyLabel }}
      </button>
    </div>

    <pre class="InstallSnippet-code"><code ref="codeEl">{{ install.command }}</code></pre>
    <p class="InstallSnippet-hint">{{ install.hint }}</p>
    <span class="InstallSnippet-live" role="status" aria-live="polite">{{
      liveMessage
    }}</span>
  </div>
</template>

<style scoped>
.InstallSnippet {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  width: 100%;
  min-width: 0;
}

.InstallSnippet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.InstallSnippet-label {
  min-width: 0;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--vp-landing-text-muted);
  overflow-wrap: anywhere;
}

.InstallSnippet-copy {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.35rem;
  min-height: 1.9rem;
  padding-block: 0.2rem;
  padding-inline: 0.6rem;
  border: 1px solid var(--vp-landing-border-strong);
  border-radius: var(--vp-landing-radius-sm);
  background-color: var(--vp-landing-surface);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--vp-landing-accent-text);
  cursor: pointer;
  transition:
    border-color 0.18s,
    background-color 0.18s,
    color 0.18s;
}

.InstallSnippet-copy:hover {
  border-color: var(--vp-landing-accent-border);
  background-color: var(--vp-landing-accent-soft);
}

.InstallSnippet-copy[data-state='copied'] {
  border-color: var(--vp-landing-live);
  color: var(--vp-landing-live);
}

.InstallSnippet-copy[data-state='failed'] {
  border-color: var(--vp-landing-accent-border);
  background-color: var(--vp-landing-accent-soft);
}

.InstallSnippet-copyIcon {
  flex: none;
  width: 0.9rem;
  height: 0.9rem;
  background-image: var(--vp-icon-copy);
  background-position: 50%;
  background-size: contain;
  background-repeat: no-repeat;
}

.InstallSnippet-copyIcon--copied {
  background-image: var(--vp-icon-copied);
}

.InstallSnippet-code {
  margin: 0;
  padding-block: 0.6rem;
  padding-inline: 0.75rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius-sm);
  background-color: var(--vp-landing-code-bg);
  color: var(--vp-landing-code-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.78rem;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  transition: border-color 0.18s;
}

.InstallSnippet-code:hover {
  border-color: var(--vp-landing-accent-border);
}

.InstallSnippet-code code {
  padding: 0;
  background-color: transparent;
  font-family: inherit;
  font-size: inherit;
  color: inherit;
}

.InstallSnippet-hint {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.InstallSnippet-live {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

@media (prefers-reduced-motion: reduce) {
  .InstallSnippet-copy,
  .InstallSnippet-code {
    transition: none;
  }
}
</style>
