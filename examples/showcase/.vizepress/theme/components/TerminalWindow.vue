<script setup lang="ts">
import type { DiffLine, StartWindow } from '../landing'

defineProps<{
  window: StartWindow
}>()

function lineSign(kind: DiffLine['kind']): string {
  if (kind === 'add') return '+'
  if (kind === 'remove') return '-'
  return '\u00A0'
}
</script>

<template>
  <div class="TerminalWindow" role="group" :aria-label="window.ariaLabel">
    <div class="TerminalWindow-bar">
      <span class="TerminalWindow-file">{{ window.label }}</span>
      <span>{{ window.note }}</span>
    </div>

    <div v-if="window.diff?.length" class="TerminalWindow-diff">
      <span
        v-for="(line, index) in window.diff"
        :key="index"
        class="TerminalWindow-line"
        :class="`TerminalWindow-line--${line.kind}`"
      >
        <span class="TerminalWindow-sign">{{ lineSign(line.kind) }}</span>
        <span class="TerminalWindow-text">{{ line.text }}</span>
      </span>
    </div>

    <div class="TerminalWindow-command">
      <span class="TerminalWindow-prompt" aria-hidden="true">$</span>
      <code>{{ window.command }}</code>
    </div>
  </div>
</template>

<style scoped>
.TerminalWindow {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-stage-code);
  color: var(--vp-stage-text);
  box-shadow: var(--vp-landing-shadow);
}

.TerminalWindow-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3rem 0.75rem;
  padding-block: 0.55rem;
  padding-inline: 0.9rem;
  border-bottom: 1px solid var(--vp-stage-border);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--vp-stage-muted);
  overflow-wrap: anywhere;
}

.TerminalWindow-file {
  font-weight: 600;
  color: var(--vp-stage-text);
}

.TerminalWindow-diff {
  display: flex;
  flex-direction: column;
  padding-block: 0.85rem 0.95rem;
  padding-inline: 0.9rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.78rem;
  font-weight: 500;
  line-height: 1.85;
}

.TerminalWindow-line {
  display: flex;
  gap: 0.5rem;
  min-width: 0;
  min-height: 1.85em;
  padding-inline: 0.25rem;
  border-radius: 4px;
}

.TerminalWindow-line--add {
  background-color: var(--vp-code-line-diff-add-color);
}

.TerminalWindow-line--add .TerminalWindow-sign {
  color: var(--vp-code-line-diff-add-symbol-color);
}

.TerminalWindow-line--remove {
  background-color: var(--vp-code-line-diff-remove-color);
}

.TerminalWindow-line--remove .TerminalWindow-sign {
  color: var(--vp-code-line-diff-remove-symbol-color);
}

.TerminalWindow-sign {
  flex: none;
  width: 0.8rem;
  color: var(--vp-stage-muted);
  user-select: none;
}

.TerminalWindow-text {
  min-width: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.TerminalWindow-command {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.45rem;
  padding-block: 0.7rem;
  padding-inline: 0.9rem;
  border-top: 1px solid var(--vp-stage-border);
  background-color: var(--vp-stage-raised);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  line-height: 1.6;
  color: var(--vp-stage-text);
  overflow-wrap: anywhere;
}

.TerminalWindow-prompt {
  color: var(--vp-stage-live);
  font-weight: 700;
}

.TerminalWindow-command code {
  font-family: inherit;
  font-size: inherit;
  color: inherit;
  overflow-wrap: anywhere;
}
</style>
