<script setup lang="ts">
import { withBase } from '@remakelive/vizepress'
</script>

<template>
  <div class="SidebarNote">
    <p class="SidebarNote-title">Static HTML. Live where it counts.</p>
    <p class="SidebarNote-text">
      Every page ships as plain HTML; the app hydrates it in the browser
      so embedded examples stay interactive.
    </p>
    <a class="SidebarNote-link" :href="withBase('/guide/vue#props-and-slots')">
      Try a live component
      <span class="vpi-arrow-right SidebarNote-arrow" aria-hidden="true" />
    </a>
  </div>
</template>

<style scoped>
.SidebarNote {
  margin-top: 1.5rem;
  padding: 0.9rem 1rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-surface-raised);
}

.SidebarNote-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 650;
  line-height: 1.4;
  color: var(--vp-landing-text);
  text-wrap: balance;
}

.SidebarNote-text {
  margin: 0.4rem 0 0;
  font-size: 0.75rem;
  line-height: 1.55;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.SidebarNote-link {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: 0.6rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--vp-landing-accent-text);
  text-decoration: none;
}

.SidebarNote-link:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.SidebarNote-arrow {
  font-size: 0.75rem;
  transition: transform 0.18s;
}

.SidebarNote-link:hover .SidebarNote-arrow {
  transform: translateX(2px);
}

.SidebarNote-link:focus-visible {
  outline: 2px solid var(--vp-landing-focus);
  outline-offset: 3px;
  border-radius: 4px;
}

@media (prefers-reduced-motion: reduce) {
  .SidebarNote-arrow {
    transition: none;
  }

  .SidebarNote-link:hover .SidebarNote-arrow {
    transform: none;
  }
}
</style>
