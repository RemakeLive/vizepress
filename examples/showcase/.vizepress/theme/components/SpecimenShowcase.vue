<script setup lang="ts">
import type { Component } from 'vue'

import { buildPath } from '../landing'
import BuildPathStep from './BuildPathStep.vue'
import SpecimenCallouts from './SpecimenCallouts.vue'
import SpecimenExports from './SpecimenExports.vue'
import SpecimenLive from './SpecimenLive.vue'
import SpecimenSearch from './SpecimenSearch.vue'

/** Sample rendered inside each numbered step, keyed by the step numeral. */
const specimenByStep: Record<string, Component> = {
  '01': SpecimenCallouts,
  '02': SpecimenLive,
  '03': SpecimenSearch,
  '04': SpecimenExports,
}
</script>

<template>
  <section
    id="landing-specimens"
    class="SpecimenShowcase"
    aria-labelledby="landing-specimens-title"
  >
    <div class="landing-container">
      <header class="landing-section-header">
        <p class="landing-eyebrow">
          <span class="SpecimenShowcase-eyebrowDot" aria-hidden="true" />
          {{ buildPath.eyebrow }}
        </p>
        <h2 id="landing-specimens-title" class="landing-section-title">
          {{ buildPath.title }}
        </h2>
        <p class="landing-section-lead">{{ buildPath.lead }}</p>
      </header>

      <ol class="SpecimenShowcase-steps" role="list">
        <BuildPathStep
          v-for="step in buildPath.steps"
          :key="step.step"
          :step="step"
        >
          <component :is="specimenByStep[step.step]" />
        </BuildPathStep>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.SpecimenShowcase {
  padding-block: 3.25rem;
  border-block: 1px solid var(--vp-landing-border);
  background: var(--vp-landing-section-demo-gradient);
}

.SpecimenShowcase-eyebrowDot {
  flex: none;
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background-color: var(--vp-landing-accent-text);
}

.SpecimenShowcase-steps {
  --build-path-gap: 0.9rem;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.9rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 40rem) {
  .SpecimenShowcase {
    padding-block: 4rem;
  }

  .SpecimenShowcase-steps {
    --build-path-gap: 2rem;
    gap: 2rem;
  }
}

@media (min-width: 60rem) {
  .SpecimenShowcase {
    padding-block: 4.75rem;
  }

  .SpecimenShowcase-steps {
    --build-path-gap: 2.75rem;
    gap: 2.75rem;
  }
}
</style>
