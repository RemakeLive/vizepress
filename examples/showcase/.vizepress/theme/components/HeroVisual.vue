<script setup lang="ts">
import { withBase } from '@remakelive/vizepress'

import { heroContent } from '../landing'

const visual = heroContent.visual
</script>

<template>
  <div class="HeroVisual" role="group" :aria-label="visual.ariaLabel">
    <figure class="HeroVisual-art">
      <figcaption class="HeroVisual-artHead">
        <span class="HeroVisual-artLabel">{{ visual.art.label }}</span>
        <span class="HeroVisual-artStatus">
          <span class="HeroVisual-artDot" aria-hidden="true" />
          {{ visual.art.status }}
        </span>
      </figcaption>
      <img
        class="HeroVisual-artImage"
        :src="withBase(visual.art.src)"
        :alt="visual.art.alt"
        :width="visual.art.width"
        :height="visual.art.height"
        decoding="async"
      />
    </figure>
  </div>
</template>

<style scoped>
.HeroVisual {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  width: 100%;
  max-width: 34rem;
  min-width: 0;
  margin-inline: auto;
}

/* The pages artwork, unboxed. */
.HeroVisual-art {
  margin: 0;
  min-width: 0;
}

.HeroVisual-artHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0.02em;
  text-transform: none;
  color: var(--vp-landing-text-muted);
}

.HeroVisual-artLabel {
  min-width: 0;
  overflow-wrap: anywhere;
}

.HeroVisual-artStatus {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.4rem;
  font-weight: 600;
  color: var(--vp-landing-accent-text);
}

.HeroVisual-artDot {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background-color: var(--vp-landing-accent-text);
  box-shadow: 0 0 0 3px var(--vp-landing-accent-soft);
}

.HeroVisual-artImage {
  display: block;
  width: 100%;
  height: auto;
  margin: 0.35rem auto 0;
  filter:
    drop-shadow(-0.65rem 1.1rem 0.9rem var(--vp-landing-hero-glow-green))
    drop-shadow(0.65rem 1.1rem 0.9rem var(--vp-landing-hero-glow-purple));
}

@media (min-width: 60rem) {
  .HeroVisual {
    margin-inline: 0 auto;
  }
}
</style>
