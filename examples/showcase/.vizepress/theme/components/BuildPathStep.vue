<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

import type { PathStep } from '../landing'
import LandingAction from './LandingAction.vue'

const props = defineProps<{
  step: PathStep
}>()

const titleId = `landing-step-${props.step.step}-title`
const kickerParts = props.step.kicker.split('·').map(part => part.trim()).filter(Boolean)
const articleElement = ref<HTMLElement | null>(null)
const revealEnabled = ref(false)
const revealed = ref(false)
let observer: IntersectionObserver | undefined

onMounted(() => {
  if (
    !articleElement.value ||
    typeof IntersectionObserver === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return
  }

  revealEnabled.value = true
  observer = new IntersectionObserver(
    entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      revealed.value = true
      observer?.disconnect()
    },
    { threshold: 0.12, rootMargin: '0px 0px -5% 0px' },
  )
  observer.observe(articleElement.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
})
</script>

<template>
  <li class="BuildPathStep" :class="`BuildPathStep--${step.tone}`">
    <article
      ref="articleElement"
      class="BuildPathStep-article"
      :class="{
        'BuildPathStep-article--reveal': revealEnabled,
        'BuildPathStep-article--revealed': revealed,
      }"
      :aria-labelledby="titleId"
    >
      <div class="BuildPathStep-rail" aria-hidden="true">
        <span class="BuildPathStep-numeral">{{ step.step }}</span>
      </div>

      <div class="BuildPathStep-text">
        <p class="BuildPathStep-kicker">
          <span v-for="part in kickerParts" :key="part" class="BuildPathStep-kicker-pill">
            {{ part }}
          </span>
        </p>
        <h3 :id="titleId" class="BuildPathStep-title">{{ step.title }}</h3>
        <p class="BuildPathStep-description">{{ step.description }}</p>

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

/* Mobile: the whole step is the card and the numeral sits beside the kicker. */
.BuildPathStep-article {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  row-gap: 1.05rem;
  min-width: 0;
  padding: 1.15rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-surface);
  transition: border-color 0.2s;
}

.BuildPathStep-article:hover,
.BuildPathStep-article:focus-within {
  border-color: var(--vp-landing-accent-border);
}

.BuildPathStep-article--reveal {
  opacity: 0;
  transform: translateY(1.25rem);
}

.BuildPathStep-article--reveal.BuildPathStep-article--revealed {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity 0.6s ease,
    transform 0.6s cubic-bezier(0.22, 1, 0.36, 1),
    border-color 0.2s;
}

.BuildPathStep-rail {
  grid-row: 1;
  grid-column: 1;
  z-index: 1;
  justify-self: start;
  align-self: start;
  display: inline-flex;
  align-items: center;
  padding-block: 0.05rem;
  padding-inline: 0.45rem;
  border: 1px solid var(--vp-landing-accent-border);
  border-radius: 999px;
  background-color: var(--vp-landing-accent-soft);
  color: var(--vp-landing-accent-text);
}

.BuildPathStep-numeral {
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.02em;
}

.BuildPathStep-text {
  grid-row: 1;
  grid-column: 1;
  min-width: 0;
}

.BuildPathStep-kicker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  padding-inline-start: 2.4rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: 0.03em;
}

.BuildPathStep-kicker-pill {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.55rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: 999px;
  background-color: var(--vp-landing-surface-raised);
  color: var(--vp-landing-text-muted);
  overflow-wrap: anywhere;
}

.BuildPathStep-title {
  margin: 0.75rem 0 0;
  font-size: clamp(1.35rem, 2.2vw, 1.65rem);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: var(--vp-landing-text);
  text-wrap: balance;
}

.BuildPathStep-description {
  margin: 0.5rem 0 0;
  max-inline-size: 46ch;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.BuildPathStep-action {
  margin-top: 1rem;
}

.BuildPathStep-more {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
}

.BuildPathStep-visual {
  grid-row: 2;
  grid-column: 1;
  min-width: 0;
}

/* Stage tone: the live sample keeps its dark panel in both color modes. */
.BuildPathStep--stage .BuildPathStep-visual {
  padding: 0.9rem;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--vp-landing-radius);
  background:
    radial-gradient(
      110% 90% at 100% 0%,
      var(--vp-stage-accent-soft),
      transparent 60%
    ),
    var(--vp-stage);
  color: var(--vp-stage-text);
  transition: border-color 0.2s;
}

.BuildPathStep--stage .BuildPathStep-visual:hover,
.BuildPathStep--stage .BuildPathStep-visual:focus-within {
  border-color: var(--vp-stage-accent-border);
}

/* Tablet: rail column on the left, copy above the sample. */
@media (min-width: 40rem) {
  .BuildPathStep-article {
    grid-template-columns: 2.5rem minmax(0, 1fr);
    column-gap: 1.25rem;
    row-gap: 1.1rem;
    padding: 0;
    border: 0;
    border-radius: 0;
    background-color: transparent;
  }

  .BuildPathStep-rail {
    grid-row: 1 / span 2;
    grid-column: 1;
    justify-self: center;
    align-self: stretch;
    flex-direction: column;
    gap: 0.3rem;
    padding: 0.1rem 0 0;
    border: 0;
    border-radius: 0;
    background-color: transparent;
  }

  .BuildPathStep-numeral {
    order: 0;
    font-size: 0.875rem;
  }

  .BuildPathStep-rail::before {
    content: '';
    order: 1;
    flex: none;
    width: 0.45rem;
    height: 0.45rem;
    border: 1px solid var(--vp-landing-accent-border);
    border-radius: 999px;
    background-color: var(--vp-landing-accent-soft);
  }

  .BuildPathStep:not(:last-child) .BuildPathStep-rail {
    margin-bottom: calc(-1 * var(--build-path-gap, 2rem));
  }

  .BuildPathStep:not(:last-child) .BuildPathStep-rail::after {
    content: '';
    order: 2;
    flex: 1 1 auto;
    width: 1px;
    margin-bottom: 0;
    background: linear-gradient(
      180deg,
      var(--vp-landing-border-strong) 0%,
      var(--vp-landing-border-strong) 55%,
      transparent 100%
    );
  }

  .BuildPathStep-kicker {
    padding-inline-start: 0;
  }

  .BuildPathStep-text {
    grid-row: 1;
    grid-column: 2;
  }

  .BuildPathStep-visual {
    grid-row: 2;
    grid-column: 2;
    padding: 1.1rem;
    border: 1px solid var(--vp-landing-border);
    border-radius: var(--vp-landing-radius);
    background-color: var(--vp-landing-surface);
    transition: border-color 0.2s;
  }

  .BuildPathStep-visual:hover,
  .BuildPathStep-visual:focus-within {
    border-color: var(--vp-landing-accent-border);
  }

  .BuildPathStep--stage .BuildPathStep-visual {
    padding: 1.1rem;
    box-shadow: var(--vp-landing-shadow);
  }
}

/* Desktop: numeral rail, copy and sample side by side. */
@media (min-width: 60rem) {
  .BuildPathStep-article {
    grid-template-columns: 3.25rem minmax(0, 5fr) minmax(0, 6fr);
    column-gap: 1.75rem;
    row-gap: 0;
    align-items: start;
  }

  .BuildPathStep-rail {
    grid-row: 1;
    grid-column: 1;
  }

  .BuildPathStep-text {
    grid-row: 1;
    grid-column: 2;
  }

  .BuildPathStep-visual {
    grid-row: 1;
    grid-column: 3;
    padding: 1.35rem;
  }

  .BuildPathStep--stage .BuildPathStep-visual {
    padding: 1.35rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .BuildPathStep-article,
  .BuildPathStep-visual {
    transition: none;
  }
}
</style>
