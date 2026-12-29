<script setup lang="ts">
import { VPLink } from '@remakelive/vizepress/theme'

import {
  capabilities,
  capabilitiesSection,
} from './proposalContent'
</script>

<template>
  <section
    class="ProposalCapabilities"
    aria-labelledby="proposal-capabilities-title"
  >
    <div class="proposal-container">
      <header class="proposal-section-head">
        <p class="proposal-kicker">{{ capabilitiesSection.kicker }}</p>
        <h2 id="proposal-capabilities-title" class="proposal-section-title">
          {{ capabilitiesSection.title }}
        </h2>
        <p class="proposal-section-lead">{{ capabilitiesSection.lead }}</p>
      </header>

      <ol class="ProposalCapabilities-list" role="list">
        <li
          v-for="item in capabilities"
          :key="item.step"
          class="ProposalCapabilities-item"
        >
          <span class="ProposalCapabilities-step" aria-hidden="true">
            {{ item.step }}
          </span>
          <div class="ProposalCapabilities-body">
            <h3 class="ProposalCapabilities-title">{{ item.title }}</h3>
            <p class="ProposalCapabilities-description">
              {{ item.description }}
            </p>
          </div>
          <div class="ProposalCapabilities-meta">
            <span class="ProposalCapabilities-tag">{{ item.tag }}</span>
            <VPLink
              class="ProposalCapabilities-link"
              :href="item.href"
              :no-icon="true"
            >
              {{ item.linkLabel }}
              <span aria-hidden="true">→</span>
            </VPLink>
          </div>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.ProposalCapabilities {
  padding-block: 1rem 3.25rem;
}

.ProposalCapabilities-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin: 2rem 0 0;
  padding: 0;
  list-style: none;
  border-bottom: 1px solid var(--vp-landing-border);
}

.ProposalCapabilities-item {
  display: grid;
  grid-template-columns: 2.25rem minmax(0, 1fr);
  column-gap: 0.75rem;
  row-gap: 0.45rem;
  padding-block: 1.15rem;
  border-top: 1px solid var(--vp-landing-border);
}

.ProposalCapabilities-step {
  grid-row: 1 / span 2;
  align-self: start;
  padding-top: 0.15rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.5;
  letter-spacing: 0.03em;
  color: var(--vp-landing-accent-text);
  font-variant-numeric: tabular-nums;
}

.ProposalCapabilities-body {
  min-width: 0;
}

.ProposalCapabilities-title {
  margin: 0;
  font-size: 1.03rem;
  font-weight: 650;
  line-height: 1.35;
  letter-spacing: -0.015em;
  color: var(--vp-landing-text);
  text-wrap: balance;
}

.ProposalCapabilities-description {
  margin: 0.35rem 0 0;
  max-inline-size: 60ch;
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.ProposalCapabilities-meta {
  grid-column: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.85rem;
}

.ProposalCapabilities-tag {
  display: inline-flex;
  align-items: center;
  padding: 0.12rem 0.45rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: 6px;
  background-color: var(--vp-landing-surface-raised);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
  overflow-wrap: anywhere;
}

.ProposalCapabilities-link {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.5;
  color: var(--vp-landing-accent-text);
  overflow-wrap: anywhere;
}

.ProposalCapabilities-link:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

@media (min-width: 60rem) {
  .ProposalCapabilities {
    padding-block: 1rem 4rem;
  }

  .ProposalCapabilities-list {
    margin-top: 2.25rem;
  }

  .ProposalCapabilities-item {
    grid-template-columns: 3rem minmax(0, 1fr) auto;
    column-gap: 1.5rem;
    align-items: center;
    padding-block: 1.25rem;
  }

  .ProposalCapabilities-step {
    grid-row: auto;
    align-self: center;
    padding-top: 0;
  }

  .ProposalCapabilities-meta {
    grid-column: auto;
    justify-content: flex-end;
  }
}
</style>
