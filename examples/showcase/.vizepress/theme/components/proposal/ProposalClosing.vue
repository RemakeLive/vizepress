<script setup lang="ts">
import { closingSection } from './proposalContent'
import ProposalAction from './ProposalAction.vue'
</script>

<template>
  <section class="ProposalClosing" aria-labelledby="proposal-closing-title">
    <div class="proposal-container">
      <div class="ProposalClosing-card">
        <h2 id="proposal-closing-title" class="ProposalClosing-title">
          {{ closingSection.title }}
        </h2>
        <p class="ProposalClosing-text">{{ closingSection.text }}</p>

        <div class="ProposalClosing-actions">
          <ProposalAction
            :href="closingSection.actions.explore.href"
            variant="primary"
          >
            {{ closingSection.actions.explore.label }}
          </ProposalAction>
          <ProposalAction
            :href="closingSection.actions.migration.href"
            variant="stageOutline"
          >
            {{ closingSection.actions.migration.label }}
          </ProposalAction>
          <ProposalAction
            :href="closingSection.actions.reference.href"
            variant="stageText"
            :arrow="false"
          >
            {{ closingSection.actions.reference.label }}
          </ProposalAction>
        </div>

        <ul class="ProposalClosing-facts" role="list">
          <li
            v-for="fact in closingSection.facts"
            :key="fact.label"
            class="ProposalClosing-fact"
          >
            <span class="ProposalClosing-factDot" aria-hidden="true" />
            <a
              v-if="fact.href"
              class="ProposalClosing-factLink"
              :href="fact.href"
              target="_blank"
              rel="noreferrer"
            >
              {{ fact.label }}
            </a>
            <template v-else>{{ fact.label }}</template>
          </li>
        </ul>
      </div>

      <p class="ProposalClosing-preview">
        Design preview · route /landing-proposal · not linked from navigation
      </p>
    </div>
  </section>
</template>

<style scoped>
.ProposalClosing {
  padding-block: 1rem 0;
}

.ProposalClosing-card {
  position: relative;
  overflow: hidden;
  padding-block: 2rem;
  padding-inline: 1.25rem;
  border: 1px solid var(--vp-stage-border);
  border-radius: 20px;
  background:
    radial-gradient(
      90% 90% at 100% 0%,
      var(--vp-landing-closing-accent),
      transparent 62%
    ),
    var(--vp-landing-closing-bg);
  color: var(--vp-stage-text);
  box-shadow: var(--vp-landing-shadow);
}

.ProposalClosing-title {
  margin: 0;
  font-size: clamp(1.55rem, 3.2vw, 2.35rem);
  font-weight: 750;
  line-height: 1.08;
  letter-spacing: -0.03em;
  color: var(--vp-stage-text);
  text-wrap: balance;
}

.ProposalClosing-text {
  margin-top: 0.8rem;
  max-inline-size: 52ch;
  line-height: 1.6;
  color: var(--vp-stage-muted);
  text-wrap: pretty;
}

.ProposalClosing-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
  margin-top: 1.5rem;
}

.ProposalClosing-facts {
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

.ProposalClosing-fact {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.ProposalClosing-factDot {
  flex: none;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background-color: var(--vp-stage-accent);
}

.ProposalClosing-factLink {
  color: var(--vp-stage-accent-text);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
  transition: color 0.18s;
}

.ProposalClosing-factLink:hover {
  color: var(--vp-stage-text);
}

.ProposalClosing-preview {
  margin: 1rem 0 0;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
  text-align: center;
}

@media (min-width: 40rem) {
  .ProposalClosing-card {
    padding-block: 2.5rem;
    padding-inline: 2.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ProposalClosing-factLink {
    transition: none;
  }
}
</style>
