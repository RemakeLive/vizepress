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
        <p class="landing-eyebrow LandingHero-eyebrow">
          <span class="LandingHero-eyebrowDot" aria-hidden="true" />
          {{ heroContent.eyebrow }}
        </p>
        <h1 id="landing-hero-title" class="LandingHero-title">
          <span
            v-for="(line, index) in heroContent.titleLines"
            :key="line"
            class="LandingHero-titleLine"
            :class="{
              'LandingHero-titleLine--accent':
                index === heroContent.titleLines.length - 1,
            }"
          >
            {{ line }}
          </span>
        </h1>
        <p class="LandingHero-subtitle">{{ heroContent.subtitle }}</p>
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
          <LandingAction
            :href="heroContent.actions.migration.href"
            variant="text"
          >
            {{ heroContent.actions.migration.label }}
          </LandingAction>
        </div>
        <InstallSnippet class="LandingHero-install" />
        <p class="LandingHero-meta">{{ heroContent.meta }}</p>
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
  background-color: var(--vp-landing-bg);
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

.LandingHero-eyebrowDot {
  flex: none;
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background-color: var(--vp-landing-accent-text);
}

.LandingHero-title {
  margin: 0.9rem 0 0;
  font-family: var(--vp-font-family-base);
  font-size: clamp(2.1rem, 5.2vw, 3.4rem);
  font-weight: 700;
  line-height: 1.04;
  letter-spacing: -0.035em;
  color: var(--vp-landing-text);
  text-wrap: balance;
}

.LandingHero-titleLine {
  display: block;
}

.LandingHero-titleLine--accent {
  color: var(--vp-landing-accent-text);
}

.LandingHero-subtitle {
  margin-top: 1.1rem;
  max-inline-size: 46ch;
  font-size: clamp(1rem, 1.3vw, 1.1rem);
  line-height: 1.65;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.LandingHero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
  margin-top: 1.6rem;
}

.LandingHero-install {
  max-inline-size: 26rem;
  margin-top: 1.15rem;
}

.LandingHero-meta {
  margin-top: 1.15rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0.04em;
  color: var(--vp-landing-text-muted);
}

.LandingHero-visual {
  min-width: 0;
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
