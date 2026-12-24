<script setup lang="ts">
import { heroContent } from '../landing'
import HeroVisual from './HeroVisual.vue'
import LandingAction from './LandingAction.vue'
</script>

<template>
  <section class="LandingHero" aria-labelledby="landing-hero-title">
    <div class="LandingHero-dots" aria-hidden="true" />
    <div class="LandingHero-glow" aria-hidden="true" />
    <div class="landing-container LandingHero-grid">
      <div class="LandingHero-content">
        <p class="landing-eyebrow LandingHero-eyebrow">
          {{ heroContent.eyebrow }}
        </p>
        <h1 id="landing-hero-title" class="LandingHero-title">
          <span
            v-for="line in heroContent.titleLines"
            :key="line"
            class="LandingHero-titleLine"
          >
            {{ line }}
          </span>
        </h1>
        <p class="LandingHero-subtitle">{{ heroContent.subtitle }}</p>
        <div class="LandingHero-actions">
          <LandingAction
            :href="heroContent.primaryAction.href"
            variant="primary"
          >
            {{ heroContent.primaryAction.label }}
          </LandingAction>
          <LandingAction
            :href="heroContent.secondaryAction.href"
            variant="outline"
          >
            {{ heroContent.secondaryAction.label }}
          </LandingAction>
          <LandingAction
            :href="heroContent.repoAction.href"
            variant="text"
            :external="heroContent.repoAction.external"
            :arrow="false"
            class="LandingHero-repo"
          >
            {{ heroContent.repoAction.label }}
          </LandingAction>
        </div>
      </div>

      <HeroVisual class="LandingHero-visual" />
    </div>
  </section>
</template>

<style scoped>
.LandingHero {
  position: relative;
  margin-top: calc(
    (var(--vp-nav-height) + var(--vp-layout-top-height, 0px)) * -1
  );
  padding: calc(
      var(--vp-nav-height) + var(--vp-layout-top-height, 0px) + 2.5rem
    )
    1.5rem 3rem;
  overflow: clip;
}

@media (min-width: 40rem) {
  .LandingHero {
    padding: calc(
        var(--vp-nav-height) + var(--vp-layout-top-height, 0px) + 3.5rem
      )
      3rem 4rem;
  }
}

@media (min-width: 60rem) {
  .LandingHero {
    padding: calc(
        var(--vp-nav-height) + var(--vp-layout-top-height, 0px) + 4.5rem
      )
      4rem 4.5rem;
  }
}

.LandingHero-dots {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background-image: radial-gradient(
    circle,
    var(--vp-landing-dot) 1px,
    transparent 1.3px
  );
  background-size: 22px 22px;
  -webkit-mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.9) 0%,
    rgba(0, 0, 0, 0.35) 45%,
    transparent 82%
  );
  mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.9) 0%,
    rgba(0, 0, 0, 0.35) 45%,
    transparent 82%
  );
}

.LandingHero-glow {
  position: absolute;
  inset-block-start: 0;
  inset-inline-end: 0;
  z-index: 0;
  width: 60%;
  height: 100%;
  pointer-events: none;
  background: radial-gradient(
    ellipse 55% 55% at 70% 30%,
    var(--vp-landing-accent-soft),
    transparent 72%
  );
}

.LandingHero-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2.25rem;
  align-items: center;
}

@media (min-width: 60rem) {
  .LandingHero-grid {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    gap: 3rem;
  }
}

.LandingHero-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.LandingHero-eyebrow {
  padding-block: 0.25rem;
  padding-inline: 0.625rem;
  border: 1px solid var(--vp-landing-accent-border);
  border-radius: var(--vp-landing-radius-sm);
  background-color: var(--vp-landing-accent-soft);
  color: var(--vp-landing-accent-text);
}

.LandingHero-title {
  margin-top: 1.125rem;
  font-family: var(--vp-font-family-base);
  font-size: clamp(2rem, 4.6vw, 3.25rem);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.03em;
  color: var(--vp-landing-text);
}

.LandingHero-titleLine {
  display: block;
}

.LandingHero-subtitle {
  margin-top: 1.125rem;
  max-inline-size: 44ch;
  font-size: clamp(1rem, 1.3vw, 1.125rem);
  line-height: 1.65;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.LandingHero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1.75rem;
}

.LandingHero-repo {
  margin-inline-start: 0.375rem;
}

@media (min-width: 60rem) {
  .LandingHero-visual {
    justify-self: end;
  }
}
</style>
