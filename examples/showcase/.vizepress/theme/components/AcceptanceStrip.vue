<script setup lang="ts">
import { closingBar } from '../landing'
import LandingAction from './LandingAction.vue'
</script>

<template>
  <section class="AcceptanceStrip" aria-label="Closing highlights">
    <div class="landing-container AcceptanceStrip-inner">
      <ul class="AcceptanceStrip-items">
        <li
          v-for="item in closingBar.items"
          :key="item"
          class="AcceptanceStrip-item"
        >
          <svg
            class="AcceptanceStrip-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.25"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m5 12.5 4 4 10-10" />
          </svg>
          <span>{{ item }}</span>
        </li>
      </ul>
      <LandingAction
        :href="closingBar.action.href"
        variant="text"
        class="AcceptanceStrip-action"
      >
        {{ closingBar.action.label }}
      </LandingAction>
    </div>
  </section>
</template>

<style scoped>
.AcceptanceStrip {
  padding-block: 1.5rem;
  border-top: 1px solid var(--vp-landing-border);
}

.AcceptanceStrip-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
}

.AcceptanceStrip-items {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.AcceptanceStrip-item {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
}

.AcceptanceStrip-icon {
  flex: none;
  width: 0.875rem;
  height: 0.875rem;
  color: var(--vp-landing-accent-text);
}

.AcceptanceStrip-action {
  margin-inline-start: auto;
}

@media (max-width: 39.999rem) {
  .AcceptanceStrip-action {
    margin-inline-start: 0;
  }
}
</style>
