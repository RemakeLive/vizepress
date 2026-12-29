<script setup lang="ts">
import { VPLink } from '@remakelive/vizepress/theme'

import Stepper from '../../../../components/Stepper.vue'
import { liveDemoSection } from './proposalContent'
import ProposalAction from './ProposalAction.vue'

const run = liveDemoSection.run
</script>

<template>
  <section class="ProposalLiveDemo" aria-labelledby="proposal-live-title">
    <div class="proposal-container ProposalLiveDemo-grid">
      <div class="ProposalLiveDemo-copy">
        <p class="proposal-kicker proposal-kicker--stage">
          {{ liveDemoSection.kicker }}
        </p>
        <h2 id="proposal-live-title" class="ProposalLiveDemo-title">
          {{ liveDemoSection.title }}
        </h2>
        <p class="ProposalLiveDemo-text">{{ liveDemoSection.text }}</p>

        <div class="proposal-window ProposalLiveDemo-source">
          <div class="proposal-window-bar">Markdown</div>
          <pre><code>{{ liveDemoSection.code }}</code></pre>
        </div>

        <VPLink
          class="ProposalLiveDemo-sourceLink"
          :href="liveDemoSection.sourceHref"
          :no-icon="true"
        >
          {{ liveDemoSection.sourceLabel }}
          <span>{{ liveDemoSection.sourceHref }}</span>
          <span aria-hidden="true">→</span>
        </VPLink>
      </div>

      <div
        class="ProposalLiveDemo-run"
        role="group"
        aria-label="Live Stepper example"
      >
        <div class="ProposalLiveDemo-runHead">
          <span class="ProposalLiveDemo-runLabel">{{ run.headLabel }}</span>
          <span class="ProposalLiveDemo-status">
            <span class="ProposalLiveDemo-statusDot" aria-hidden="true" />
            {{ run.status }}
          </span>
        </div>

        <div class="ProposalLiveDemo-stage">
          <Stepper :initial="run.initial">
            <template #label="{ count }">
              <strong>{{ run.countLabel }} {{ count }}</strong>
            </template>
          </Stepper>
        </div>

        <p class="ProposalLiveDemo-caption">
          Rendered from the Markdown source beside it.
        </p>

        <ProposalAction
          class="ProposalLiveDemo-include"
          :href="run.includeHref"
          variant="stageText"
          :arrow="false"
        >
          {{ run.includeLabel }}
        </ProposalAction>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ProposalLiveDemo {
  padding-block: 2.75rem;
  border-block: 1px solid var(--vp-stage-border);
  background-color: var(--vp-stage);
  color: var(--vp-stage-text);
}

.ProposalLiveDemo-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2rem;
  align-items: center;
}

.ProposalLiveDemo-copy {
  min-width: 0;
}

.ProposalLiveDemo-title {
  margin: 0.6rem 0 0;
  font-size: clamp(1.55rem, 3vw, 2.2rem);
  font-weight: 750;
  line-height: 1.08;
  letter-spacing: -0.03em;
  color: var(--vp-stage-text);
  text-wrap: balance;
}

.ProposalLiveDemo-text {
  margin: 0.75rem 0 0;
  max-inline-size: 54ch;
  font-size: 1rem;
  line-height: 1.65;
  color: var(--vp-stage-muted);
  text-wrap: pretty;
}

.ProposalLiveDemo-source {
  margin-top: 1.4rem;
}

.ProposalLiveDemo-sourceLink {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  margin-top: 0.75rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.5;
  color: var(--vp-stage-accent-text);
  overflow-wrap: anywhere;
}

.ProposalLiveDemo-sourceLink span {
  color: var(--vp-stage-muted);
  font-weight: 500;
}

.ProposalLiveDemo-sourceLink:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.ProposalLiveDemo-run {
  min-width: 0;
  padding: 1.1rem;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--proposal-radius, 16px);
  background-color: var(--vp-stage-raised);
}

.ProposalLiveDemo-runHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--vp-stage-muted);
}

.ProposalLiveDemo-runLabel {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ProposalLiveDemo-status {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.4rem;
  font-weight: 600;
  color: var(--vp-stage-live);
}

.ProposalLiveDemo-statusDot {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background-color: var(--vp-stage-live);
  box-shadow: 0 0 0 3px var(--vp-stage-live-soft);
}

.ProposalLiveDemo-stage {
  margin-top: 0.9rem;
  padding-block: 0.95rem;
  padding-inline: 1rem;
  border: 1px solid var(--vp-stage-border);
  border-inline-start: 3px solid var(--vp-stage-accent);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-stage);
}

.ProposalLiveDemo-stage :deep(.stepper) {
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  padding: 0;
  border: 0;
  border-radius: 0;
}

.ProposalLiveDemo-stage :deep(.stepper strong) {
  font-size: 0.9375rem;
  font-weight: 650;
  line-height: 1.4;
  color: var(--vp-stage-text);
}

.ProposalLiveDemo-stage :deep(.stepper button) {
  min-height: 2.25rem;
  padding-block: 0.4rem;
  padding-inline: 0.85rem;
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

.ProposalLiveDemo-stage :deep(.stepper button:first-of-type) {
  border-color: var(--vp-stage-accent-fill);
  background-color: var(--vp-stage-accent-fill);
  color: var(--vp-stage-accent-on);
}

.ProposalLiveDemo-stage :deep(.stepper button:first-of-type:hover) {
  border-color: var(--vp-stage-accent-hover);
  background-color: var(--vp-stage-accent-hover);
}

.ProposalLiveDemo-stage :deep(.stepper button:last-of-type) {
  border-color: var(--vp-stage-accent-border);
  background-color: transparent;
  color: var(--vp-stage-accent-text);
}

.ProposalLiveDemo-stage :deep(.stepper button:last-of-type:hover) {
  background-color: var(--vp-stage-accent-soft);
}

.ProposalLiveDemo-stage :deep(.stepper button:focus-visible) {
  outline: 2px solid var(--vp-stage-focus);
  outline-offset: 2px;
}

.ProposalLiveDemo-caption {
  margin: 0.85rem 0 0;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--vp-stage-muted);
}

.ProposalLiveDemo-include {
  margin-top: 0.35rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 500;
}

@media (min-width: 60rem) {
  .ProposalLiveDemo {
    padding-block: 4rem;
  }

  .ProposalLiveDemo-grid {
    grid-template-columns: minmax(0, 1fr) minmax(0, 0.95fr);
    gap: 3.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ProposalLiveDemo-stage :deep(.stepper button) {
    transition: none;
  }
}
</style>
