<script setup lang="ts">
import ProposalCapabilities from './ProposalCapabilities.vue'
import ProposalClosing from './ProposalClosing.vue'
import ProposalHero from './ProposalHero.vue'
import ProposalLiveDemo from './ProposalLiveDemo.vue'
import ProposalMigration from './ProposalMigration.vue'
import ProposalSpecimens from './ProposalSpecimens.vue'
</script>

<template>
  <main class="ProposalLanding">
    <ProposalHero />
    <ProposalCapabilities />
    <ProposalLiveDemo />
    <ProposalSpecimens />
    <ProposalMigration />
    <ProposalClosing />
  </main>
</template>

<style>
/* Isolated preview styles. Every selector is scoped under .ProposalLanding so
   this route cannot affect the rest of the showcase. */
.ProposalLanding {
  --proposal-max: 72rem;
  --proposal-pad: 1.25rem;
  --proposal-radius: 16px;
  background-color: var(--vp-landing-section-proposal);
  color: var(--vp-landing-text);
  font-family: var(--vp-font-family-base);
  line-height: 1.6;
  overflow-x: clip;
}

@media (min-width: 40rem) {
  .ProposalLanding {
    --proposal-pad: 2.5rem;
  }
}

@media (min-width: 60rem) {
  .ProposalLanding {
    --proposal-pad: 4rem;
  }
}

.ProposalLanding *,
.ProposalLanding *::before,
.ProposalLanding *::after {
  box-sizing: border-box;
}

.ProposalLanding .proposal-container {
  width: 100%;
  max-width: var(--proposal-max);
  margin-inline: auto;
  padding-inline: var(--proposal-pad);
}

.ProposalLanding a {
  color: inherit;
  text-decoration: none;
}

.ProposalLanding :focus-visible {
  outline: 2px solid var(--vp-landing-focus);
  outline-offset: 2px;
}

.ProposalLanding .ProposalLiveDemo :focus-visible,
.ProposalLanding .ProposalSpecimenPlate--stage :focus-visible,
.ProposalLanding .ProposalMigration-window :focus-visible,
.ProposalLanding .ProposalClosing-card :focus-visible {
  outline-color: var(--vp-stage-focus);
}

.ProposalLanding .proposal-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin: 0;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  font-weight: 500;
  line-height: 1.5;
  letter-spacing: 0.02em;
  text-transform: none;
  color: var(--vp-landing-accent-text);
}

.ProposalLanding .proposal-kicker::before {
  content: '';
  flex: none;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background-color: currentColor;
}

.ProposalLanding .proposal-kicker--stage {
  color: var(--vp-stage-accent-text);
}

.ProposalLanding .proposal-section-head {
  max-inline-size: 46rem;
}

.ProposalLanding .proposal-section-title {
  margin: 0.55rem 0 0;
  font-family: var(--vp-font-family-base);
  font-size: clamp(1.55rem, 3vw, 2.2rem);
  font-weight: 750;
  line-height: 1.1;
  letter-spacing: -0.03em;
  color: var(--vp-landing-text);
  text-wrap: balance;
}

.ProposalLanding .proposal-section-lead {
  margin: 0.75rem 0 0;
  max-inline-size: 64ch;
  font-size: 1rem;
  line-height: 1.65;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.ProposalLanding .proposal-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

.ProposalLanding .proposal-window {
  overflow: hidden;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--vp-landing-radius, 12px);
  background-color: var(--vp-stage-code);
  color: var(--vp-stage-text);
}

.ProposalLanding .proposal-window-bar {
  padding-block: 0.5rem;
  padding-inline: 0.85rem;
  border-bottom: 1px solid var(--vp-stage-border);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--vp-stage-muted);
  overflow-wrap: anywhere;
}

.ProposalLanding .proposal-window pre {
  margin: 0;
  padding: 0.9rem 1rem 1rem;
  color: var(--vp-stage-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.78rem;
  font-weight: 500;
  line-height: 1.85;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.ProposalLanding .proposal-window pre code {
  font-family: inherit;
  font-size: inherit;
  font-weight: inherit;
  color: inherit;
}

.ProposalLanding .proposal-code-comment {
  color: var(--vp-stage-muted);
}

.ProposalLanding .proposal-code-tag {
  color: var(--vp-stage-accent-text);
  font-weight: 600;
}
</style>
