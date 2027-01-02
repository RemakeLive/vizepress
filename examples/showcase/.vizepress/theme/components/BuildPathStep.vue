<script setup lang="ts">
import type { PathStep } from '../landing'
import LandingAction from './LandingAction.vue'

const props = defineProps<{
  step: PathStep
}>()

const titleId = `landing-step-${props.step.step}-title`
const kickerParts = props.step.kicker.split('·').map(part => part.trim()).filter(Boolean)
</script>

<template>
  <li class="BuildPathStep" :class="`BuildPathStep--${step.tone}`">
    <article
      class="BuildPathStep-article"
      :aria-labelledby="titleId"
    >
      <div class="BuildPathStep-rail" aria-hidden="true">
        <span class="BuildPathStep-numeral">{{ step.step }}</span>
      </div>

      <div class="BuildPathStep-text">
        <p class="BuildPathStep-kicker">
          <template v-for="(part, index) in kickerParts" :key="part">
            <span
              v-if="index > 0"
              class="BuildPathStep-kicker-sep"
              aria-hidden="true"
            >&middot;</span>
            <code class="BuildPathStep-kicker-tag">{{ part }}</code>
          </template>
        </p>
        <h3 :id="titleId" class="BuildPathStep-title">{{ step.title }}</h3>
        <p class="BuildPathStep-description">{{ step.description }}</p>

        <div class="BuildPathStep-actions">
          <LandingAction
            class="BuildPathStep-action"
            :href="step.action.href"
            variant="text"
          >
            {{ step.action.label }}
          </LandingAction>

          <ul
            class="BuildPathStep-more"
            role="list"
            :aria-label="step.moreLabel"
          >
            <li v-for="link in step.more" :key="link.href">
              <LandingAction :href="link.href" variant="chip">
                {{ link.label }}
              </LandingAction>
            </li>
          </ul>
        </div>
      </div>

      <div class="BuildPathStep-visual">
        <slot />
      </div>
    </article>
  </li>
</template>

<style scoped>
.BuildPathStep {
  min-width: 0;
}

/* Mobile-first: copy card and visual card stack cleanly without nested frames. */
.BuildPathStep-article {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.85rem;
  min-width: 0;
}

.BuildPathStep-rail {
  position: absolute;
  top: 1.15rem;
  left: 1.2rem;
  z-index: 1;
  display: inline-flex;
  align-items: center;
}

.BuildPathStep-numeral {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2rem;
  padding: 0.15rem 0.45rem;
  border: 1px solid var(--vp-landing-showcase-accent-border);
  border-radius: var(--vp-landing-radius-control);
  background-color: var(--vp-landing-copy-accent-soft);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.02em;
  color: var(--vp-landing-showcase-accent-text);
}

/* Translucent copy panel backed by calibrated alpha + moderate blur. */
.BuildPathStep-text {
  min-width: 0;
  padding: 3.1rem 1.2rem 1.25rem;
  border: 1px solid var(--vp-landing-copy-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-copy-surface);
  -webkit-backdrop-filter: blur(var(--vp-landing-copy-blur));
  backdrop-filter: blur(var(--vp-landing-copy-blur));
  transition: border-color var(--vp-landing-duration);
}

.BuildPathStep-article:focus-within .BuildPathStep-text {
  border-color: var(--vp-landing-copy-border-hover);
}

/* Deliberate code-label group rather than floating pills. */
.BuildPathStep-kicker {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3rem 0.45rem;
  max-width: 100%;
  margin: 0;
  padding: 0.3rem 0.55rem;
  border: 1px solid var(--vp-landing-copy-border-subtle);
  border-radius: var(--vp-landing-radius-label);
  background-color: var(--vp-landing-copy-inset);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: -0.01em;
  color: var(--vp-landing-copy-kicker-text);
}

.BuildPathStep-kicker-tag {
  padding: 0;
  border: 0;
  background: transparent;
  font-family: inherit;
  font-size: inherit;
  font-weight: 600;
  color: var(--vp-landing-copy-kicker-text);
  overflow-wrap: anywhere;
}

.BuildPathStep-kicker-sep {
  color: var(--vp-landing-copy-text-muted);
  user-select: none;
}

.BuildPathStep-title {
  margin: 0.85rem 0 0;
  font-size: clamp(1.35rem, 2vw, 1.75rem);
  font-weight: 700;
  line-height: 1.18;
  letter-spacing: -0.025em;
  color: var(--vp-landing-copy-title);
  text-wrap: balance;
}

.BuildPathStep-description {
  margin: 0.6rem 0 0;
  max-inline-size: 44ch;
  font-size: 0.9375rem;
  line-height: 1.65;
  color: var(--vp-landing-copy-text-muted);
  text-wrap: pretty;
}

.BuildPathStep-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.85rem;
  width: 100%;
  margin-top: 1.25rem;
}

.BuildPathStep-more {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.BuildPathStep-visual {
  min-width: 0;
  padding: 1.1rem;
  border: 1px solid var(--vp-landing-visual-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-visual-surface);
  color: var(--vp-landing-text);
  transition: border-color var(--vp-landing-duration);
}

.BuildPathStep--stage .BuildPathStep-visual {
  border-color: var(--vp-stage-border);
  background-color: var(--vp-stage);
  color: var(--vp-stage-text);
}

@media (hover: hover) {
  .BuildPathStep-text:hover {
    border-color: var(--vp-landing-copy-border-hover);
  }

  .BuildPathStep-visual:hover,
  .BuildPathStep-visual:focus-within {
    border-color: var(--vp-landing-showcase-accent-border);
  }

  .BuildPathStep--stage .BuildPathStep-visual:hover,
  .BuildPathStep--stage .BuildPathStep-visual:focus-within {
    border-color: var(--vp-stage-accent-border);
  }
}

@media (min-width: 40rem) {
  .BuildPathStep-article {
    position: static;
    grid-template-columns: 2.5rem minmax(0, 1fr);
    column-gap: 1.25rem;
    row-gap: 1rem;
  }

  .BuildPathStep-rail {
    position: static;
    grid-row: 1 / span 2;
    grid-column: 1;
    justify-self: center;
    align-self: stretch;
    flex-direction: column;
    gap: 0.45rem;
    padding: 0.15rem 0 0;
  }

  .BuildPathStep-numeral {
    order: 0;
    min-width: 2.125rem;
    font-size: 0.8125rem;
  }

  .BuildPathStep-rail::before {
    content: '';
    order: 1;
    flex: none;
    width: 0.4rem;
    height: 0.4rem;
    border-radius: var(--vp-landing-radius-marker);
    background-color: var(--vp-landing-showcase-accent-dot);
  }

  .BuildPathStep:not(:last-child) .BuildPathStep-rail {
    margin-bottom: calc(-1 * var(--build-path-gap, 2rem));
  }

  .BuildPathStep:not(:last-child) .BuildPathStep-rail::after {
    content: '';
    order: 2;
    flex: 1 1 auto;
    width: 1px;
    background-color: var(--vp-landing-showcase-rail-line);
  }

  .BuildPathStep-text {
    grid-row: 1;
    grid-column: 2;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 1.35rem 1.4rem;
  }

  .BuildPathStep-visual {
    grid-row: 2;
    grid-column: 2;
    padding: 1.25rem;
  }

  .BuildPathStep--stage .BuildPathStep-visual {
    border-color: var(--vp-landing-visual-border);
    box-shadow: var(--vp-landing-stage-shadow);
  }
}

@media (min-width: 60rem) {
  .BuildPathStep-article {
    grid-template-columns: 3.25rem minmax(0, 1fr) minmax(0, 1fr);
    column-gap: 1.5rem;
    row-gap: 0;
    align-items: stretch;
  }

  .BuildPathStep-rail {
    grid-row: 1;
    grid-column: 1;
  }

  .BuildPathStep-numeral {
    min-width: 2.25rem;
  }

  .BuildPathStep-text {
    grid-row: 1;
    grid-column: 2;
    height: 100%;
    padding: 1.6rem;
  }

  .BuildPathStep-actions {
    margin-top: auto;
    padding-top: 1.35rem;
  }

  .BuildPathStep-visual {
    grid-row: 1;
    grid-column: 3;
    height: 100%;
    padding: 1.5rem;
  }

  .BuildPathStep--stage .BuildPathStep-visual {
    border-color: var(--vp-landing-visual-border);
    box-shadow: var(--vp-landing-stage-shadow);
  }
}

@media (prefers-reduced-motion: reduce) {
  .BuildPathStep-text,
  .BuildPathStep-visual {
    transition: none;
  }
}
</style>
