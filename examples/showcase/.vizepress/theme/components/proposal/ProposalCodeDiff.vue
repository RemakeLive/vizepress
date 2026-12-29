<script setup lang="ts">
import type { DiffLine } from './proposalContent'

defineProps<{
  lines: DiffLine[]
  label: string
}>()

function lineSign(kind: DiffLine['kind']): string {
  if (kind === 'add') return '+'
  if (kind === 'remove') return '-'
  return '\u00A0'
}
</script>

<template>
  <div class="ProposalCodeDiff" role="group" :aria-label="label">
    <span
      v-for="(line, index) in lines"
      :key="index"
      class="ProposalCodeDiff-line"
      :class="`ProposalCodeDiff-line--${line.kind}`"
    >
      <span class="ProposalCodeDiff-sign">
        {{ lineSign(line.kind) }}
      </span>
      <span class="ProposalCodeDiff-text">{{ line.text }}</span>
    </span>
  </div>
</template>

<style scoped>
.ProposalCodeDiff {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 0.75rem 0.9rem 0.85rem;
  overflow: hidden;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--vp-landing-radius-sm, 8px);
  background-color: var(--vp-stage-code);
  color: var(--vp-stage-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.78rem;
  font-weight: 500;
  line-height: 1.85;
}

.ProposalCodeDiff-line {
  display: flex;
  gap: 0.5rem;
  min-width: 0;
  min-height: 1.85em;
  padding-inline: 0.25rem;
  border-radius: 4px;
}

.ProposalCodeDiff-line--add {
  background-color: var(--vp-code-line-diff-add-color);
}

.ProposalCodeDiff-line--add .ProposalCodeDiff-sign {
  color: var(--vp-code-line-diff-add-symbol-color);
}

.ProposalCodeDiff-line--remove {
  background-color: var(--vp-code-line-diff-remove-color);
}

.ProposalCodeDiff-line--remove .ProposalCodeDiff-sign {
  color: var(--vp-code-line-diff-remove-symbol-color);
}

.ProposalCodeDiff-line--highlight {
  background-color: var(--vp-code-line-highlight-color);
  box-shadow: inset 2px 0 0 var(--vp-stage-accent);
}

.ProposalCodeDiff-sign {
  flex: none;
  width: 0.8rem;
  color: var(--vp-stage-muted);
  user-select: none;
}

.ProposalCodeDiff-text {
  min-width: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
