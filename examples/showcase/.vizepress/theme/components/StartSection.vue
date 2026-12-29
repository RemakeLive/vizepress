<script setup lang="ts">
import type { StartPath } from '../landing'
import { startSection } from '../landing'
import LandingAction from './LandingAction.vue'
import TerminalWindow from './TerminalWindow.vue'

interface CopySegment {
  text: string
  code: boolean
}

/** Split backticked runs so facts render inline code without hardcoded copy. */
function splitCode(text: string): CopySegment[] {
  return text
    .split('`')
    .map((part, index) => ({ text: part, code: index % 2 === 1 }))
    .filter((segment) => segment.text !== '')
}

const paths: StartPath[] = startSection.paths

const panels = paths.map((path, index) => ({
  ...path,
  headingId: `landing-start-path-${index + 1}-title`,
  facts: (path.facts ?? []).map(splitCode),
}))
</script>

<template>
  <section class="StartSection" aria-labelledby="landing-start-title">
    <div class="landing-container">
      <header class="landing-section-header">
        <p class="landing-eyebrow">
          <span class="StartSection-eyebrowDot" aria-hidden="true" />
          {{ startSection.eyebrow }}
        </p>
        <h2 id="landing-start-title" class="landing-section-title">
          {{ startSection.title }}
        </h2>
        <p class="landing-section-lead">{{ startSection.lead }}</p>
      </header>

      <ul class="StartSection-paths" role="list">
        <li v-for="panel in panels" :key="panel.title" class="StartSection-path">
          <article
            class="StartSection-panel"
            :aria-labelledby="panel.headingId"
          >
            <p class="StartSection-kicker">{{ panel.kicker }}</p>
            <h3 :id="panel.headingId" class="StartSection-heading">
              {{ panel.title }}
            </h3>
            <p class="StartSection-description">{{ panel.description }}</p>

            <ul
              v-if="panel.facts.length"
              class="StartSection-facts"
              role="list"
              :aria-label="panel.factsLabel"
            >
              <li
                v-for="(fact, index) in panel.facts"
                :key="index"
                class="StartSection-fact"
              >
                <span class="StartSection-dot" aria-hidden="true" />
                <span>
                  <template v-for="(segment, run) in fact" :key="run">
                    <code v-if="segment.code" class="StartSection-code">{{
                      segment.text
                    }}</code>
                    <template v-else>{{ segment.text }}</template>
                  </template>
                </span>
              </li>
            </ul>

            <TerminalWindow
              class="StartSection-window"
              :window="panel.window"
            />

            <LandingAction
              class="StartSection-action"
              :href="panel.action.href"
              variant="outline"
            >
              {{ panel.action.label }}
            </LandingAction>
          </article>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.StartSection {
  padding-block: 3.25rem 0;
  background-color: var(--vp-landing-bg);
}

.StartSection-eyebrowDot {
  flex: none;
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background-color: var(--vp-landing-accent-text);
}

.StartSection-paths {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.9rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.StartSection-path {
  display: flex;
  min-width: 0;
}

.StartSection-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 1.2rem 1.15rem 1.25rem;
  border: 1px solid var(--vp-landing-border);
  border-top: 2px solid var(--vp-landing-accent-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-surface-raised);
  transition: border-color 0.2s;
}

.StartSection-panel:hover,
.StartSection-panel:focus-within {
  border-color: var(--vp-landing-accent-border);
}

.StartSection-kicker {
  margin: 0;
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.04em;
  color: var(--vp-landing-accent-text);
  overflow-wrap: anywhere;
}

.StartSection-heading {
  margin: 0.35rem 0 0;
  font-size: 1.0625rem;
  font-weight: 650;
  line-height: 1.35;
  letter-spacing: -0.015em;
  color: var(--vp-landing-text);
  text-wrap: balance;
}

.StartSection-description {
  margin: 0.45rem 0 0;
  max-inline-size: 46ch;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.StartSection-facts {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin: 0.9rem 0 0;
  padding: 0;
  list-style: none;
}

.StartSection-fact {
  display: flex;
  align-items: baseline;
  gap: 0.55rem;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--vp-landing-text);
  text-wrap: pretty;
}

.StartSection-dot {
  flex: none;
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background-color: var(--vp-landing-accent);
  transform: translateY(-0.1rem);
}

.StartSection-code {
  padding: 0.06rem 0.34rem;
  border-radius: 5px;
  background-color: var(--vp-landing-surface);
  color: var(--vp-landing-code-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.82em;
  overflow-wrap: anywhere;
}

/* The bottom margin keeps a floor under the auto margin of the action, so
   the two CTAs line up when the cards stretch to the same height. */
.StartSection-window {
  min-width: 0;
  margin-block: 1rem;
}

.StartSection-action {
  align-self: flex-start;
  margin-top: auto;
}

@media (min-width: 40rem) {
  .StartSection {
    padding-block: 4rem 0;
  }

  .StartSection-paths {
    gap: 1.1rem;
  }

  .StartSection-panel {
    padding: 1.4rem 1.35rem 1.45rem;
  }
}

@media (min-width: 60rem) {
  .StartSection {
    padding-block: 4.75rem 0;
  }

  .StartSection-paths {
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
    gap: 1.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .StartSection-panel {
    transition: none;
  }
}
</style>
