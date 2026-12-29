<script setup lang="ts">
import { SITE_RELEASE_LABEL } from '../../site-info'
</script>

<template>
  <span class="vp-version-badge">
    <span class="vp-version-badge-dot" aria-hidden="true" />
    {{ SITE_RELEASE_LABEL }}
  </span>
</template>

<style scoped>
.vp-version-badge {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.35rem;
  margin-inline-start: 0.5rem;
  padding-block: 0.125rem;
  padding-inline: 0.4rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius-sm);
  background-color: var(--vp-landing-surface-raised);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--vp-landing-text-muted);
  white-space: nowrap;
}

.vp-version-badge-dot {
  flex: none;
  width: 0.35rem;
  height: 0.35rem;
  border-radius: 999px;
  background-color: var(--vp-landing-accent-text);
}
</style>
