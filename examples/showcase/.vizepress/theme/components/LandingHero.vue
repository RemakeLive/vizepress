<script setup lang="ts">
import { heroContent } from '../landing'
import HeroVisual from './HeroVisual.vue'
import InstallSnippet from './InstallSnippet.vue'
import LandingAction from './LandingAction.vue'
</script>

<template>
  <section class="LandingHero" aria-labelledby="landing-hero-title">
    <div class="landing-container LandingHero-grid">
      <div class="LandingHero-content">
        <h1 id="landing-hero-title" class="LandingHero-title">
          <span class="LandingHero-name">{{ heroContent.name }}</span>
          <span class="LandingHero-text">{{ heroContent.text }}</span>
        </h1>
        <p class="LandingHero-subtitle">{{ heroContent.tagline }}</p>
        <div class="LandingHero-actions">
          <LandingAction
            :href="heroContent.actions.primary.href"
            variant="primary"
          >
            {{ heroContent.actions.primary.label }}
          </LandingAction>
          <LandingAction
            :href="heroContent.actions.secondary.href"
            variant="outline"
          >
            {{ heroContent.actions.secondary.label }}
          </LandingAction>
        </div>
        <div class="LandingHero-migration">
          <LandingAction
            class="LandingHero-migrationLink"
            :href="heroContent.actions.migration.href"
            variant="text"
          >
            {{ heroContent.actions.migration.label }}
          </LandingAction>
        </div>
        <InstallSnippet class="LandingHero-install" />
      </div>

      <HeroVisual class="LandingHero-visual" />
    </div>
  </section>
</template>

<style scoped>
.LandingHero {
  margin-top: calc(
    (var(--vp-nav-height) + var(--vp-layout-top-height, 0px)) * -1
  );
  padding-block: calc(
      var(--vp-nav-height) + var(--vp-layout-top-height, 0px) + 2.25rem
    )
    3.25rem;
  overflow: clip;
  background: var(--vp-landing-hero-gradient);
}

.LandingHero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2.25rem;
  align-items: center;
}

.LandingHero-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.LandingHero-title {
  margin: 0;
  font-family: var(--vp-font-family-base);
  font-size: clamp(2.1rem, 5.2vw, 3.4rem);
  font-weight: 700;
  line-height: 1.04;
  letter-spacing: -0.035em;
  color: var(--vp-landing-text);
  text-wrap: balance;
}

.LandingHero-name,
.LandingHero-text {
  display: block;
}

.LandingHero-name {
  color: var(--vp-landing-accent-text);
}

.LandingHero-subtitle {
  margin-top: 1rem;
  max-inline-size: 42ch;
  font-size: clamp(1rem, 1.3vw, 1.1rem);
  line-height: 1.75;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.LandingHero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.LandingHero-migration {
  max-inline-size: 100%;
  margin-top: 1rem;
  padding-inline-start: 0.75rem;
  border-inline-start: 2px solid var(--vp-landing-accent-border);
}

.LandingHero-migration .LandingHero-migrationLink {
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.45;
  color: var(--vp-landing-accent-text);
  text-decoration: underline;
  text-decoration-color: var(--vp-landing-accent-border);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.22em;
  text-align: start;
  white-space: normal;
  text-wrap: pretty;
}

.LandingHero-migration .LandingHero-migrationLink:hover {
  text-decoration-color: currentColor;
}

.LandingHero-install {
  max-inline-size: 26rem;
  margin-top: 1.15rem;
}

.LandingHero-visual {
  position: relative;
  isolation: isolate;
  min-width: 0;
}

.LandingHero-visual::before {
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
  .LandingHero {
    padding-block: calc(
        var(--vp-nav-height) + var(--vp-layout-top-height, 0px) + 3.75rem
      )
      4.75rem;
  }

  .LandingHero-grid {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    gap: 3.5rem;
  }

  .LandingHero-visual {
    justify-self: end;
  }
}
</style>
