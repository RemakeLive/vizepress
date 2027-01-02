<script setup lang="ts">
import { searchSpecimen } from '../landing'

interface ExcerptSegment {
  text: string
  match: boolean
}

function highlight(excerpt: string, match: string): ExcerptSegment[] {
  const start = excerpt.toLowerCase().indexOf(match.toLowerCase())
  if (start < 0 || match === '') return [{ text: excerpt, match: false }]
  const end = start + match.length
  return [
    { text: excerpt.slice(0, start), match: false },
    { text: excerpt.slice(start, end), match: true },
    { text: excerpt.slice(end), match: false },
  ].filter((segment) => segment.text !== '')
}

const search = searchSpecimen
const results = searchSpecimen.results.map((result) => ({
  ...result,
  segments: highlight(result.excerpt, result.match),
}))
</script>

<template>
  <div class="SpecimenSearch">
    <div class="SpecimenSearch-bar" aria-hidden="true">
      <span class="SpecimenSearch-icon vpi-search" />
      <span class="SpecimenSearch-placeholder">{{ search.placeholder }}</span>
      <span class="SpecimenSearch-shortcut">{{ search.shortcut }}</span>
    </div>

    <ul class="SpecimenSearch-results" role="list">
      <li
        v-for="result in results"
        :key="result.heading"
        class="SpecimenSearch-result"
      >
        <p class="SpecimenSearch-breadcrumb">
          {{ result.section }} &rsaquo; {{ result.heading }}
        </p>
        <p class="SpecimenSearch-excerpt">
          <template v-for="(segment, index) in result.segments" :key="index">
            <mark v-if="segment.match" class="SpecimenSearch-mark">{{
              segment.text
            }}</mark>
            <template v-else>{{ segment.text }}</template>
          </template>
        </p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.SpecimenSearch {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  min-width: 0;
}

.SpecimenSearch-bar {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-block: 0.45rem;
  padding-inline: 0.6rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius-sm);
  background-color: var(--vp-landing-surface-raised);
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--vp-landing-text-muted);
}

.SpecimenSearch-icon {
  flex: none;
  font-size: 0.9rem;
}

.SpecimenSearch-placeholder {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}

.SpecimenSearch-shortcut {
  flex: none;
  padding-block: 0.1rem;
  padding-inline: 0.35rem;
  border: 1px solid var(--vp-landing-border-strong);
  border-radius: 5px;
  background-color: var(--vp-landing-surface);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
}

.SpecimenSearch-results {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.SpecimenSearch-result {
  padding-block: 0.55rem;
  padding-inline: 0.65rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius-sm);
}

.SpecimenSearch-result:first-child {
  border-color: var(--vp-landing-accent-border);
  background-color: var(--vp-landing-accent-soft);
}

.SpecimenSearch-breadcrumb {
  margin: 0;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
  overflow-wrap: anywhere;
}

.SpecimenSearch-excerpt {
  margin: 0.2rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: var(--vp-landing-text);
  text-wrap: pretty;
}

.SpecimenSearch-mark {
  padding-block: 0.05rem;
  padding-inline: 0.15rem;
  border-radius: 3px;
  background-color: var(--vp-landing-surface);
  color: var(--vp-landing-accent-text);
  font-weight: 600;
}
</style>
