<script setup lang="ts">
import { calloutsSpecimen } from '../landing'

interface CalloutSegment {
  text: string
  code: boolean
}

function splitCode(body: string): CalloutSegment[] {
  return body
    .split('`')
    .map((text, index) => ({ text, code: index % 2 === 1 }))
    .filter((segment) => segment.text !== '')
}

const details = calloutsSpecimen.details
const notes = calloutsSpecimen.notes.map((note) => ({
  ...note,
  segments: splitCode(note.body),
}))
</script>

<template>
  <div class="SpecimenCallouts">
    <div
      v-for="note in notes"
      :key="note.title"
      class="SpecimenCallout"
      :class="`SpecimenCallout--${note.kind}`"
    >
      <p class="SpecimenCallout-title">{{ note.title }}</p>
      <p class="SpecimenCallout-body">
        <template v-for="(segment, index) in note.segments" :key="index">
          <code v-if="segment.code" class="SpecimenCallout-code">{{
            segment.text
          }}</code>
          <template v-else>{{ segment.text }}</template>
        </template>
      </p>
    </div>

    <details class="SpecimenCallout SpecimenCallout--details" open>
      <summary class="SpecimenCallout-summary">{{ details.summary }}</summary>
      <pre class="SpecimenCallout-source"><code>{{ details.source }}</code></pre>
    </details>
  </div>
</template>

<style scoped>
.SpecimenCallouts {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.SpecimenCallout {
  padding: 0.6rem 0.8rem;
  border: 1px solid transparent;
  border-radius: var(--vp-landing-radius-sm);
  font-size: 0.8125rem;
  line-height: 1.6;
  color: var(--vp-landing-text);
}

.SpecimenCallout + .SpecimenCallout {
  margin-top: 0.55rem;
}

.SpecimenCallout--tip {
  background-color: var(--vp-custom-block-tip-bg);
}

.SpecimenCallout--warning {
  background-color: var(--vp-custom-block-warning-bg);
}

.SpecimenCallout--details {
  background-color: var(--vp-custom-block-details-bg);
}

.SpecimenCallout-title {
  margin: 0;
  font-weight: 600;
}

.SpecimenCallout-body {
  margin: 0.1rem 0 0;
  text-wrap: pretty;
}

.SpecimenCallout-code {
  padding: 0.1rem 0.3rem;
  border-radius: 4px;
  background-color: var(--vp-custom-block-tip-code-bg);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  overflow-wrap: anywhere;
}

.SpecimenCallout--warning .SpecimenCallout-code {
  background-color: var(--vp-custom-block-warning-code-bg);
}

.SpecimenCallout-summary {
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.SpecimenCallout-source {
  margin: 0.55rem 0 0;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--vp-landing-radius-sm);
  background-color: var(--vp-stage-code);
  color: var(--vp-stage-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.SpecimenCallout-source code {
  padding: 0;
  background-color: transparent;
  color: inherit;
  font-size: inherit;
}
</style>
