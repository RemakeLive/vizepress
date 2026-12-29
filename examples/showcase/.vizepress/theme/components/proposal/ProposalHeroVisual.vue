<script setup lang="ts">
import Counter from '../../../../components/Counter.vue'
import { heroCopy } from './proposalContent'

const visual = heroCopy.visual
</script>

<template>
  <div class="ProposalHeroVisual" role="group" :aria-label="visual.ariaLabel">
    <div class="ProposalHeroVisual-cue">
      <span class="ProposalHeroVisual-cueLabel">{{ visual.cueLabel }}</span>
      <span class="ProposalHeroVisual-status">
        <span class="ProposalHeroVisual-statusDot" aria-hidden="true" />
        {{ visual.status }}
      </span>
    </div>

    <div class="ProposalHeroVisual-window" aria-hidden="true">
      <div class="ProposalHeroVisual-windowBar">
        {{ visual.windowTitle }}
      </div>
      <pre class="ProposalHeroVisual-source"><code><span class="proposal-code-comment">{{ visual.commentLine }}</span>
<span class="proposal-code-tag">{{ visual.componentLine }}</span></code></pre>
    </div>

    <div class="ProposalHeroVisual-preview">
      <div class="ProposalHeroVisual-previewHead">
        <span>{{ visual.previewTitle }}</span>
        <span>{{ visual.previewComponent }}</span>
      </div>
      <div class="ProposalHeroVisual-previewRow">
        <span class="ProposalHeroVisual-previewName">
          {{ visual.previewComponent }}
        </span>
        <Counter :start="visual.counterStart" />
      </div>
    </div>

    <div class="ProposalHeroVisual-flow">
      <span class="ProposalHeroVisual-flowItem">
        {{ visual.flowStatic }}
      </span>
      <span class="ProposalHeroVisual-flowArrow" aria-hidden="true">→</span>
      <span class="ProposalHeroVisual-flowItem ProposalHeroVisual-flowItem--live">
        <span class="ProposalHeroVisual-flowDot" aria-hidden="true" />
        {{ visual.flowLive }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.ProposalHeroVisual {
  position: relative;
  width: 100%;
  max-width: 32rem;
  margin-inline: auto;
  padding: 1.25rem;
  overflow: hidden;
  border: 1px solid var(--vp-stage-border);
  border-radius: 20px;
  background:
    radial-gradient(
      90% 80% at 12% 0%,
      var(--vp-stage-accent-soft),
      transparent 62%
    ),
    var(--vp-stage);
  color: var(--vp-stage-text);
  box-shadow: var(--vp-landing-shadow);
}

.ProposalHeroVisual-cue {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--vp-stage-muted);
}

.ProposalHeroVisual-cueLabel {
  min-width: 0;
  overflow-wrap: anywhere;
}

.ProposalHeroVisual-status {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 0.4rem;
  font-weight: 600;
  color: var(--vp-stage-live);
}

.ProposalHeroVisual-statusDot {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 999px;
  background-color: var(--vp-stage-live);
  box-shadow: 0 0 0 3px var(--vp-stage-live-soft);
}

.ProposalHeroVisual-window {
  margin-top: 0.9rem;
  overflow: hidden;
  border: 1px solid var(--vp-stage-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-stage-code);
}

.ProposalHeroVisual-windowBar {
  padding-block: 0.5rem;
  padding-inline: 0.85rem;
  border-bottom: 1px solid var(--vp-stage-border);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--vp-stage-muted);
  overflow-wrap: anywhere;
}

.ProposalHeroVisual-source {
  margin: 0;
  padding: 0.95rem 1rem 1.05rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.9;
  color: var(--vp-stage-text);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.ProposalHeroVisual-source code {
  font-family: inherit;
  font-size: inherit;
  font-weight: inherit;
  color: inherit;
}

.ProposalHeroVisual-preview {
  margin-top: 1rem;
  padding-block: 0.85rem 0.95rem;
  padding-inline: 0.9rem;
  border: 1px solid var(--vp-stage-border);
  border-inline-start: 3px solid var(--vp-stage-accent);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-stage-raised);
}

.ProposalHeroVisual-previewHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--vp-stage-muted);
}

.ProposalHeroVisual-previewRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 0.7rem;
}

.ProposalHeroVisual-previewName {
  font-size: 0.9375rem;
  font-weight: 650;
  line-height: 1.4;
  color: var(--vp-stage-text);
}

.ProposalHeroVisual-preview :deep(.Counter) {
  gap: 0.3rem;
}

.ProposalHeroVisual-preview :deep(.Counter-button) {
  width: 1.75rem;
  height: 1.75rem;
  border-color: var(--vp-stage-accent-border);
  border-radius: 7px;
  background-color: var(--vp-stage-accent-soft);
  color: var(--vp-stage-accent-text);
  transition:
    background-color 0.18s,
    color 0.18s;
}

.ProposalHeroVisual-preview :deep(.Counter-button:hover) {
  border-color: var(--vp-stage-accent-fill);
  background-color: var(--vp-stage-accent-fill);
  color: var(--vp-stage-accent-on);
}

.ProposalHeroVisual-preview :deep(.Counter-button:focus-visible) {
  outline: 2px solid var(--vp-stage-focus);
  outline-offset: 2px;
}

.ProposalHeroVisual-preview :deep(.Counter-value) {
  color: var(--vp-stage-text);
}

.ProposalHeroVisual-flow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.95rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  letter-spacing: 0.04em;
  color: var(--vp-stage-muted);
}

.ProposalHeroVisual-flowArrow {
  color: var(--vp-stage-muted);
}

.ProposalHeroVisual-flowItem {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.15rem 0.45rem;
  border: 1px solid var(--vp-stage-border);
  border-radius: 6px;
  background-color: var(--vp-stage-raised);
}

.ProposalHeroVisual-flowItem--live {
  border-color: var(--vp-stage-accent-border);
  color: var(--vp-stage-live);
}

.ProposalHeroVisual-flowDot {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background-color: var(--vp-stage-live);
}

@media (min-width: 60rem) {
  .ProposalHeroVisual {
    margin-inline: 0 auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ProposalHeroVisual-preview :deep(.Counter-button) {
    transition: none;
  }
}
</style>
