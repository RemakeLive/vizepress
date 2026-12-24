<script setup lang="ts">
import Stepper from '../../../components/Stepper.vue'
import {
  capabilitiesSection,
  capabilityHighlights,
  featuredCapability,
} from '../landing'
</script>

<template>
  <div class="CapabilitiesPanel">
    <header class="landing-section-header">
      <p class="landing-eyebrow">{{ capabilitiesSection.eyebrow }}</p>
      <h2 id="landing-capabilities-title" class="landing-section-title">
        {{ capabilitiesSection.title }}
      </h2>
    </header>

    <article class="CapabilitiesFeatured">
      <div
        class="CapabilitiesThumb"
        role="group"
        aria-label="Interactive Stepper preview"
      >
        <Stepper :initial="3">
          <template #label="{ count }">
            <strong>Count: {{ count }}</strong>
          </template>
        </Stepper>
      </div>
      <div class="CapabilitiesFeaturedBody">
        <h3 class="CapabilitiesFeaturedTitle">{{ featuredCapability.title }}</h3>
        <p class="CapabilitiesFeaturedDescription">
          {{ featuredCapability.description }}
        </p>
      </div>
    </article>

    <ul class="CapabilitiesList">
      <li
        v-for="item in capabilityHighlights"
        :key="item.title"
        class="CapabilitiesItem"
      >
        <span class="CapabilitiesItemMark" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.25"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="m5 12.5 4 4 10-10" />
          </svg>
        </span>
        <div>
          <h3 class="CapabilitiesItemTitle">{{ item.title }}</h3>
          <p class="CapabilitiesItemDescription">{{ item.description }}</p>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.CapabilitiesFeatured {
  display: grid;
  grid-template-columns: 7rem minmax(0, 1fr);
  gap: 0.875rem;
  align-items: center;
  padding: 1rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-surface-raised);
}

@media (min-width: 48rem) {
  .CapabilitiesFeatured {
    grid-template-columns: 9.5rem minmax(0, 1fr);
    gap: 1.25rem;
    padding: 1.25rem;
  }
}

.CapabilitiesThumb {
  min-width: 0;
}

.CapabilitiesThumb :deep(.stepper) {
  gap: 0.375rem;
  padding: 0.5rem;
  border-color: var(--vp-landing-border);
  border-radius: var(--vp-landing-radius-sm);
  background-color: var(--vp-landing-surface);
  color: var(--vp-landing-text);
  font-size: 0.75rem;
}

.CapabilitiesThumb :deep(.stepper button) {
  padding-block: 0.2rem;
  padding-inline: 0.5rem;
  border-radius: 6px;
  font-size: 0.6875rem;
}

.CapabilitiesFeaturedTitle {
  font-size: 1rem;
  font-weight: 650;
  line-height: 1.3;
  letter-spacing: -0.01em;
  color: var(--vp-landing-text);
}

.CapabilitiesFeaturedDescription {
  margin-top: 0.375rem;
  font-size: 0.875rem;
  line-height: 1.55;
  color: var(--vp-landing-text-muted);
}

.CapabilitiesList {
  margin: 1.25rem 0 0;
  padding: 0;
  list-style: none;
}

.CapabilitiesItem {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding-block: 0.875rem;
  border-bottom: 1px solid var(--vp-landing-border);
}

.CapabilitiesItem:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.CapabilitiesItemMark {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  margin-top: 0.0625rem;
  border: 1px solid var(--vp-landing-accent-border);
  border-radius: 999px;
  background-color: var(--vp-landing-accent-soft);
  color: var(--vp-landing-accent-text);
}

.CapabilitiesItemMark svg {
  width: 0.8125rem;
  height: 0.8125rem;
}

.CapabilitiesItemTitle {
  font-size: 0.9375rem;
  font-weight: 650;
  line-height: 1.35;
  color: var(--vp-landing-text);
}

.CapabilitiesItemDescription {
  margin-top: 0.25rem;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: var(--vp-landing-text-muted);
}
</style>
