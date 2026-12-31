<script setup lang="ts">
import Stepper from '../../../components/Stepper.vue'
import { liveSpecimen } from '../landing'
import LandingAction from './LandingAction.vue'

const live = liveSpecimen
</script>

<template>
  <div class="SpecimenLive">
    <div class="SpecimenLive-head">
      <span class="SpecimenLive-headLabel">{{ live.headLabel }}</span>
      <span class="SpecimenLive-status">
        <span class="SpecimenLive-statusDot" aria-hidden="true" />
        {{ live.status }}
      </span>
    </div>

    <div
      class="SpecimenLive-run"
      role="group"
      :aria-label="live.headLabel"
    >
      <Stepper :initial="live.initial">
        <template #label="{ count }">
          <strong>{{ live.countLabel }} {{ count }}</strong>
        </template>
      </Stepper>
    </div>

    <pre class="landing-code SpecimenLive-source"><code>{{ live.source }}</code></pre>

    <LandingAction
      :href="live.include.href"
      variant="text"
      class="SpecimenLive-include"
    >
      {{ live.include.label }}
    </LandingAction>
  </div>
</template>

<style scoped>
.SpecimenLive {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.SpecimenLive-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0.02em;
  text-transform: none;
  color: var(--vp-stage-muted);
}

.SpecimenLive-headLabel {
  min-width: 0;
  overflow-wrap: anywhere;
}

.SpecimenLive-status {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.4rem;
  font-weight: 600;
  color: var(--vp-stage-live);
}

.SpecimenLive-statusDot {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background-color: var(--vp-stage-live);
  box-shadow: 0 0 0 3px var(--vp-stage-live-soft);
}

.SpecimenLive-run {
  margin-top: 0.85rem;
  padding-block: 0.9rem;
  padding-inline: 0.95rem;
  border: 1px solid var(--vp-stage-border);
  border-left: 3px solid var(--vp-stage-accent);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-stage-raised);
}

.SpecimenLive-run :deep(.stepper) {
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  padding: 0;
  border: 0;
  border-radius: 0;
}

.SpecimenLive-run :deep(.stepper strong) {
  font-size: 0.9375rem;
  font-weight: 650;
  line-height: 1.4;
  color: var(--vp-stage-text);
}

.SpecimenLive-run :deep(.stepper button) {
  min-height: 2.25rem;
  padding: 0.4rem 0.85rem;
  border: 1px solid transparent;
  border-radius: 7px;
  font-family: var(--vp-font-family-base);
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
  transition:
    background-color 0.18s,
    border-color 0.18s,
    color 0.18s;
}

.SpecimenLive-run :deep(.stepper button:first-of-type) {
  border-color: var(--vp-stage-accent-fill);
  background-color: var(--vp-stage-accent-fill);
  color: var(--vp-stage-accent-on);
}

.SpecimenLive-run :deep(.stepper button:first-of-type:hover) {
  border-color: var(--vp-stage-accent-hover);
  background-color: var(--vp-stage-accent-hover);
}

.SpecimenLive-run :deep(.stepper button:last-of-type) {
  border-color: var(--vp-stage-accent-border);
  background-color: transparent;
  color: var(--vp-stage-accent-text);
}

.SpecimenLive-run :deep(.stepper button:last-of-type:hover) {
  background-color: var(--vp-stage-accent-soft);
}

.SpecimenLive-source {
  margin-top: 0.85rem;
}

.SpecimenLive-include {
  align-self: flex-start;
  margin-top: 0.75rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 500;
}

/* The example is always on a dark stage, including in light mode. */
.SpecimenLive :deep(.LandingAction.text) {
  color: var(--vp-stage-accent-text);
}

.SpecimenLive :deep(.LandingAction.text:hover) {
  color: var(--vp-stage-text);
}

@media (prefers-reduced-motion: reduce) {
  .SpecimenLive-run :deep(.stepper button) {
    transition: none;
  }
}
</style>
