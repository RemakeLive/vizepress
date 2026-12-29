<script setup lang="ts">
import { VPLink } from '@remakelive/vizepress/theme'

defineProps<{
  kicker: string
  title: string
  description: string
  href: string
  linkLabel: string
  tone: 'chrome' | 'stage'
}>()
</script>

<template>
  <article
    class="ProposalSpecimenPlate"
    :class="`ProposalSpecimenPlate--${tone}`"
  >
    <header class="ProposalSpecimenPlate-head">
      <p class="ProposalSpecimenPlate-kicker">{{ kicker }}</p>
      <h3 class="ProposalSpecimenPlate-title">{{ title }}</h3>
      <p class="ProposalSpecimenPlate-description">{{ description }}</p>
    </header>

    <div class="ProposalSpecimenPlate-body">
      <slot />
    </div>

    <footer class="ProposalSpecimenPlate-foot">
      <VPLink
        class="ProposalSpecimenPlate-link"
        :href="href"
        :no-icon="true"
      >
        {{ linkLabel }}<span aria-hidden="true"> →</span>
      </VPLink>
    </footer>
  </article>
</template>

<style scoped>
.ProposalSpecimenPlate {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
}

.ProposalSpecimenPlate--chrome {
  padding-top: 0.9rem;
  border-top: 1px solid var(--vp-landing-border-strong);
}

.ProposalSpecimenPlate--stage {
  padding: 1.1rem;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--proposal-radius, 16px);
  background-color: var(--vp-stage);
  color: var(--vp-stage-text);
}

.ProposalSpecimenPlate-head {
  min-width: 0;
}

.ProposalSpecimenPlate-kicker {
  margin: 0;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--vp-landing-accent-text);
  overflow-wrap: anywhere;
}

.ProposalSpecimenPlate--stage .ProposalSpecimenPlate-kicker {
  color: var(--vp-stage-accent-text);
}

.ProposalSpecimenPlate-title {
  margin: 0.35rem 0 0;
  font-size: 1.05rem;
  font-weight: 650;
  line-height: 1.3;
  letter-spacing: -0.015em;
  color: var(--vp-landing-text);
  text-wrap: balance;
}

.ProposalSpecimenPlate--stage .ProposalSpecimenPlate-title {
  color: var(--vp-stage-text);
}

.ProposalSpecimenPlate-description {
  margin: 0.4rem 0 0;
  max-inline-size: 52ch;
  font-size: 0.875rem;
  line-height: 1.55;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.ProposalSpecimenPlate--stage .ProposalSpecimenPlate-description {
  color: var(--vp-stage-muted);
}

.ProposalSpecimenPlate-body {
  flex: 1;
  min-width: 0;
  margin-top: 1rem;
}

.ProposalSpecimenPlate-foot {
  margin-top: 0.9rem;
  padding-top: 0.85rem;
}

.ProposalSpecimenPlate--chrome .ProposalSpecimenPlate-foot {
  border-top: 1px solid var(--vp-landing-border);
}

.ProposalSpecimenPlate--stage .ProposalSpecimenPlate-foot {
  border-top: 1px solid var(--vp-stage-border);
}

.ProposalSpecimenPlate-link {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1.5;
  color: var(--vp-landing-accent-text);
  overflow-wrap: anywhere;
}

.ProposalSpecimenPlate--stage .ProposalSpecimenPlate-link {
  color: var(--vp-stage-accent-text);
}

.ProposalSpecimenPlate-link:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
</style>
