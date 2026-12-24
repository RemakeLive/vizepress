<script setup lang="ts">
import { SITE_RELEASE_LABEL } from '../../site-info'
</script>

<template>
  <span class="vp-version-badge">{{ SITE_RELEASE_LABEL }}</span>
</template>

<style scoped>
.vp-version-badge {
  flex: none;
  margin-inline-start: 0.5rem;
  padding-block: 0.125rem;
  padding-inline: 0.375rem;
  border: 1px solid var(--vp-landing-accent-border, rgba(91, 61, 245, 0.42));
  border-radius: var(--vp-landing-radius-sm, 8px);
  background-color: var(--vp-landing-accent-soft, rgba(91, 61, 245, 0.1));
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--vp-landing-accent-text, #5b3df5);
  white-space: nowrap;
}
</style>
