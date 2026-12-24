<script setup lang="ts">
import { withBase } from '@remakelive/vizepress'

import { capabilitiesSection, developerHighlight } from '../landing'
import LandingAction from './LandingAction.vue'
</script>

<template>
  <div class="DeveloperHighlights">
    <header class="landing-section-header">
      <p class="landing-eyebrow">{{ capabilitiesSection.developerEyebrow }}</p>
      <h2 id="landing-highlights-title" class="landing-section-title">
        {{ capabilitiesSection.developerTitle }}
      </h2>
    </header>

    <figure class="DeveloperQuote">
      <blockquote class="DeveloperQuote-text">
        <p>“{{ developerHighlight.quote }}”</p>
      </blockquote>
      <figcaption class="DeveloperAuthor">
        <span class="DeveloperAvatar" aria-hidden="true">
          {{ developerHighlight.author.initials }}
        </span>
        <span class="DeveloperAuthorInfo">
          <span class="DeveloperName">{{ developerHighlight.author.name }}</span>
          <span class="DeveloperRole">{{ developerHighlight.author.role }}</span>
        </span>
      </figcaption>
    </figure>

    <article class="DeveloperCard">
      <div class="DeveloperCard-thumb" aria-hidden="true">
        <img
          :src="withBase('/pages.svg')"
          alt=""
          width="120"
          height="99"
          loading="lazy"
        />
      </div>
      <div class="DeveloperCard-body">
        <h3 class="DeveloperCard-title">{{ developerHighlight.card.title }}</h3>
        <p class="DeveloperCard-description">
          {{ developerHighlight.card.description }}
        </p>
      </div>
      <LandingAction
        :href="developerHighlight.card.action.href"
        variant="primary"
        class="DeveloperCard-action"
      >
        {{ developerHighlight.card.action.label }}
      </LandingAction>
    </article>
  </div>
</template>

<style scoped>
.DeveloperQuote {
  margin: 0;
  padding: 1.25rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-surface-raised);
}

.DeveloperQuote-text {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 500;
  line-height: 1.6;
  color: var(--vp-landing-text);
  text-wrap: pretty;
}

.DeveloperQuote-text p {
  margin: 0;
}

.DeveloperAuthor {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  margin-top: 1rem;
}

.DeveloperAvatar {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--vp-landing-accent-border);
  border-radius: 999px;
  background-color: var(--vp-landing-accent-soft);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--vp-landing-accent-text);
}

.DeveloperAuthorInfo {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.DeveloperName {
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.4;
  color: var(--vp-landing-text);
}

.DeveloperRole {
  font-size: 0.75rem;
  line-height: 1.4;
  color: var(--vp-landing-text-muted);
}

.DeveloperCard {
  display: grid;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  grid-template-areas:
    'thumb body'
    'action action';
  gap: 0.75rem 1rem;
  align-items: center;
  margin-top: 1rem;
  padding: 1rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-surface);
}

@media (min-width: 48rem) {
  .DeveloperCard {
    grid-template-columns: 5.25rem minmax(0, 1fr) auto;
    grid-template-areas: 'thumb body action';
  }
}

.DeveloperCard-thumb {
  grid-area: thumb;
  overflow: hidden;
  border-radius: var(--vp-landing-radius-sm);
}

.DeveloperCard-thumb img {
  display: block;
  width: 100%;
  height: auto;
}

.DeveloperCard-body {
  grid-area: body;
  min-width: 0;
}

.DeveloperCard-title {
  font-size: 0.9375rem;
  font-weight: 650;
  line-height: 1.35;
  color: var(--vp-landing-text);
}

.DeveloperCard-description {
  margin-top: 0.25rem;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: var(--vp-landing-text-muted);
}

.DeveloperCard-action {
  grid-area: action;
  justify-self: start;
}

@media (min-width: 48rem) {
  .DeveloperCard-action {
    justify-self: end;
  }
}
</style>
