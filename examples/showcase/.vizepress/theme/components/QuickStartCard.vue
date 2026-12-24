<script setup lang="ts">
import type { QuickStartCardContent } from '../landing'
import LandingAction from './LandingAction.vue'

defineProps<{
  card: QuickStartCardContent
}>()
</script>

<template>
  <article class="QuickStartCard" :class="card.tone">
    <p class="QuickStartCard-eyebrow">{{ card.eyebrow }}</p>
    <h3 class="QuickStartCard-title">{{ card.title }}</h3>
    <p class="QuickStartCard-description">{{ card.description }}</p>
    <pre class="landing-code QuickStartCard-snippet"><code>{{ card.snippet }}</code></pre>
    <div class="QuickStartCard-footer">
      <LandingAction :href="card.action.href" variant="text">
        {{ card.action.label }}
      </LandingAction>
    </div>
  </article>
</template>

<style scoped>
.QuickStartCard {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 1.5rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-surface-raised);
  transition:
    border-color 0.18s,
    background-color 0.18s,
    transform 0.18s;
}

.QuickStartCard:focus-within {
  border-color: var(--vp-landing-accent-border);
}

@media (prefers-reduced-motion: no-preference) {
  .QuickStartCard:hover {
    transform: translateY(-2px);
  }
}

.QuickStartCard.accent {
  border-color: var(--vp-landing-accent);
  background-color: var(--vp-landing-accent);
  color: var(--vp-landing-on-accent);
}

.QuickStartCard.outline {
  border-color: var(--vp-landing-accent-border);
  background-color: var(--vp-landing-surface);
}

.QuickStartCard.accent :deep(.LandingAction.text),
.QuickStartCard.accent :deep(.LandingAction.text:hover) {
  color: var(--vp-landing-on-accent);
}

.QuickStartCard.accent .QuickStartCard-eyebrow {
  color: var(--vp-landing-on-accent);
}

.QuickStartCard-eyebrow {
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--vp-landing-accent-text);
}

.QuickStartCard-title {
  margin-top: 0.75rem;
  font-size: 1.125rem;
  font-weight: 650;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: inherit;
}

.QuickStartCard.accent .QuickStartCard-title,
.QuickStartCard.accent .QuickStartCard-description {
  color: var(--vp-landing-on-accent);
}

.QuickStartCard-description {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--vp-landing-text-muted);
}

.QuickStartCard-snippet {
  margin-top: 1.25rem;
}

.QuickStartCard.accent .QuickStartCard-snippet {
  border-color: rgba(255, 255, 255, 0.28);
  background-color: rgba(19, 11, 64, 0.28);
  color: var(--vp-landing-on-accent);
}

.QuickStartCard-footer {
  margin-top: auto;
  padding-top: 1.25rem;
}
</style>
