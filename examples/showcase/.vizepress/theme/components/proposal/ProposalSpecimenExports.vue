<script setup lang="ts">
import { exportFiles } from './proposalContent'
</script>

<template>
  <div class="ProposalExports">
    <ul class="ProposalExports-list" role="list">
      <li
        v-for="file in exportFiles"
        :key="file.name"
        class="ProposalExports-item"
      >
        <code class="ProposalExports-name">{{ file.name }}</code>
        <span class="ProposalExports-note">{{ file.note }}</span>
      </li>
    </ul>
    <p class="ProposalExports-footnote">
      Only enable exports for reviewed public sources.
    </p>
  </div>
</template>

<style scoped>
.ProposalExports {
  min-width: 0;
}

.ProposalExports-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--vp-landing-border);
}

.ProposalExports-item {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.25rem 0.75rem;
  padding-block: 0.55rem;
  border-bottom: 1px solid var(--vp-landing-border);
}

.ProposalExports-name {
  font-family: var(--vp-font-family-mono);
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.5;
  color: var(--vp-landing-accent-text);
  overflow-wrap: anywhere;
}

.ProposalExports-note {
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
  text-align: end;
}

.ProposalExports-footnote {
  margin: 0.65rem 0 0;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
}
</style>
