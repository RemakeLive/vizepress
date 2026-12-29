<script setup lang="ts">
import { VPLink } from '@remakelive/vizepress/theme'

import { closingBar } from '../landing'
import LandingAction from './LandingAction.vue'
</script>

<template>
  <section class="AcceptanceStrip" aria-labelledby="landing-closing-title">
    <div class="landing-container">
      <div class="AcceptanceStrip-card">
        <h2 id="landing-closing-title" class="AcceptanceStrip-title">
          {{ closingBar.title }}
        </h2>
        <p class="AcceptanceStrip-text">{{ closingBar.text }}</p>
        <div class="AcceptanceStrip-actions">
          <LandingAction
            :href="closingBar.actions.explore.href"
            variant="primary"
          >
            {{ closingBar.actions.explore.label }}
          </LandingAction>
          <LandingAction
            :href="closingBar.actions.migration.href"
            variant="stage"
          >
            {{ closingBar.actions.migration.label }}
          </LandingAction>
          <LandingAction
            :href="closingBar.actions.reference.href"
            variant="text"
            :arrow="false"
          >
            {{ closingBar.actions.reference.label }}
          </LandingAction>
        </div>
        <ul class="AcceptanceStrip-facts" role="list">
          <li
            v-for="fact in closingBar.facts"
            :key="fact.label"
            class="AcceptanceStrip-fact"
          >
            <span class="AcceptanceStrip-factDot" aria-hidden="true" />
            <VPLink
              v-if="fact.href"
              class="AcceptanceStrip-factLink"
              :href="fact.href"
            >
              {{ fact.label }}
            </VPLink>
            <template v-else>{{ fact.label }}</template>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.AcceptanceStrip {
  padding-block: 3rem 0;
  background-color: var(--vp-landing-bg);
}

@media (min-width: 40rem) {
  .AcceptanceStrip {
    padding-block: 3.5rem 0;
  }
}

@media (min-width: 60rem) {
  .AcceptanceStrip {
    padding-block: 4rem 0;
  }
}

.AcceptanceStrip-card {
  position: relative;
  overflow: hidden;
  padding-block: 2rem;
  padding-inline: 1.25rem;
  border: 1px solid var(--vp-stage-border);
  border-radius: 20px;
  background:
    radial-gradient(
      90% 90% at 100% 0%,
      var(--vp-stage-accent-soft),
      transparent 62%
    ),
    var(--vp-stage);
  color: var(--vp-stage-text);
  box-shadow: var(--vp-landing-shadow);
}

.AcceptanceStrip-title {
  margin: 0;
  font-size: clamp(1.55rem, 3.2vw, 2.35rem);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.03em;
  color: var(--vp-stage-text);
  text-wrap: balance;
}

.AcceptanceStrip-text {
  margin-top: 0.8rem;
  max-inline-size: 52ch;
  line-height: 1.6;
  color: var(--vp-stage-muted);
}

.AcceptanceStrip-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
  margin-top: 1.5rem;
}

.AcceptanceStrip-actions :deep(.LandingAction.text) {
  color: var(--vp-stage-accent-text);
}

.AcceptanceStrip-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem 1.25rem;
  margin: 1.75rem 0 0;
  padding: 1rem 0 0;
  list-style: none;
  border-top: 1px solid var(--vp-stage-border);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--vp-stage-muted);
}

.AcceptanceStrip-fact {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.AcceptanceStrip-factDot {
  flex: none;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background-color: var(--vp-stage-accent);
}

.AcceptanceStrip-factLink {
  color: var(--vp-stage-accent-text);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
  transition: color 0.18s;
}

.AcceptanceStrip-factLink:hover {
  color: var(--vp-stage-text);
}

@media (min-width: 40rem) {
  .AcceptanceStrip-card {
    padding-block: 2.5rem;
    padding-inline: 2.25rem;
  }
}
</style>
