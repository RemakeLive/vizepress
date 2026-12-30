<script setup lang="ts">
import { heroCopy } from './proposalContent'
import ProposalAction from './ProposalAction.vue'
import ProposalHeroVisual from './ProposalHeroVisual.vue'
</script>

<template>
  <section class="ProposalHero" aria-labelledby="proposal-hero-title">
    <div class="proposal-container ProposalHero-grid">
      <div class="ProposalHero-copy">
        <p class="proposal-kicker">{{ heroCopy.eyebrow }}</p>
        <h1 id="proposal-hero-title" class="ProposalHero-title">
          <span
            v-for="(line, index) in heroCopy.titleLines"
            :key="line"
            class="ProposalHero-titleLine"
            :class="{
              'ProposalHero-titleLine--accent':
                index === heroCopy.titleLines.length - 1,
            }"
          >
            {{ line }}
          </span>
        </h1>
        <p class="ProposalHero-subtitle">{{ heroCopy.subtitle }}</p>
        <div class="ProposalHero-actions">
          <ProposalAction
            :href="heroCopy.actions.primary.href"
            variant="primary"
          >
            {{ heroCopy.actions.primary.label }}
          </ProposalAction>
          <ProposalAction
            :href="heroCopy.actions.secondary.href"
            variant="outline"
          >
            {{ heroCopy.actions.secondary.label }}
          </ProposalAction>
          <ProposalAction
            :href="heroCopy.actions.repo.href"
            variant="text"
            :external="heroCopy.actions.repo.external"
            :arrow="false"
          >
            {{ heroCopy.actions.repo.label }}
          </ProposalAction>
        </div>
        <p class="ProposalHero-meta">{{ heroCopy.meta }}</p>
      </div>

      <ProposalHeroVisual class="ProposalHero-visual" />
    </div>
  </section>
</template>

<style scoped>
.ProposalHero {
  padding-block: 2.25rem 2.75rem;
  background: var(--vp-landing-hero-gradient);
}

.ProposalHero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2.25rem;
  align-items: center;
}

.ProposalHero-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.ProposalHero-title {
  margin: 0.9rem 0 0;
  font-family: var(--vp-font-family-base);
  font-size: clamp(2.1rem, 5.2vw, 3.4rem);
  font-weight: 750;
  line-height: 1.04;
  letter-spacing: -0.035em;
  color: var(--vp-landing-text);
  text-wrap: balance;
}

.ProposalHero-titleLine {
  display: block;
}

.ProposalHero-titleLine--accent {
  color: var(--vp-landing-accent-text);
}

.ProposalHero-subtitle {
  margin-top: 1rem;
  max-inline-size: 46ch;
  font-size: clamp(1rem, 1.3vw, 1.1rem);
  line-height: 1.65;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.ProposalHero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.ProposalHero-meta {
  margin-top: 1.25rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0.04em;
  color: var(--vp-landing-text-muted);
}

.ProposalHero-visual {
  position: relative;
  isolation: isolate;
  min-width: 0;
}

.ProposalHero-visual::before {
  content: '';
  position: absolute;
  z-index: -1;
  left: 50%;
  bottom: -6%;
  width: 90%;
  max-width: 30rem;
  height: 62%;
  transform: translateX(-50%);
  border-radius: 999px;
  background:
    radial-gradient(
      ellipse at 25% 50%,
      var(--vp-landing-hero-glow-green),
      transparent 58%
    ),
    radial-gradient(
      ellipse at 75% 50%,
      var(--vp-landing-hero-glow-purple),
      transparent 58%
    );
  filter: blur(16px);
  pointer-events: none;
}

@media (min-width: 60rem) {
  .ProposalHero {
    padding-block: 3.75rem 4.25rem;
  }

  .ProposalHero-grid {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    gap: 3.5rem;
  }

  .ProposalHero-visual {
    justify-self: end;
  }
}
</style>
