<script setup lang="ts">
import Counter from '../../../components/Counter.vue'
import { heroContent } from '../landing'

const visual = heroContent.visual
</script>

<template>
  <div class="HeroVisual" role="group" aria-label="Live component preview">
    <div class="HeroVisual-command" aria-hidden="true">
      <span class="vpi-search HeroVisual-commandIcon" />
      <span>{{ visual.commandLabel }}</span>
      <span class="HeroVisual-commandSlash">/</span>
      <span>{{ visual.commandTarget }}</span>
    </div>

    <div class="HeroVisual-code">
      <div class="HeroVisual-bar">
        <span class="HeroVisual-dots" aria-hidden="true">
          <span class="HeroVisual-dot" />
          <span class="HeroVisual-dot" />
          <span class="HeroVisual-dot" />
        </span>
        <span class="HeroVisual-windowTitle">{{ visual.windowTitle }}</span>
      </div>
      <pre class="HeroVisual-source"><code><span class="HeroVisual-comment">{{ visual.commentLine }}</span>
<span class="HeroVisual-tag">{{ visual.componentLine }}</span></code></pre>
      <div class="HeroVisual-glow" aria-hidden="true" />
    </div>

    <div class="HeroVisual-preview">
      <div class="HeroVisual-previewHeader">
        <span>{{ visual.previewTitle }}</span>
        <span class="HeroVisual-status">
          <span class="HeroVisual-statusDot" aria-hidden="true" />
          {{ visual.status }}
        </span>
      </div>
      <div class="HeroVisual-previewBody">
        <span class="HeroVisual-previewName">{{ visual.previewComponent }}</span>
        <Counter :start="visual.counterStart" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.HeroVisual {
  position: relative;
  width: 100%;
  max-width: 29rem;
  margin-inline: auto;
  padding: 2rem 0.75rem 2.75rem 0.25rem;
}

.HeroVisual-command {
  position: absolute;
  top: 0;
  inset-inline-end: 0;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding-block: 0.375rem;
  padding-inline: 0.625rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius-sm);
  background-color: var(--vp-landing-surface);
  box-shadow: var(--vp-landing-shadow);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.4;
  color: var(--vp-landing-text-muted);
}

.HeroVisual-commandIcon {
  font-size: 0.8125rem;
  color: var(--vp-landing-accent-text);
}

.HeroVisual-commandSlash {
  color: var(--vp-landing-border);
}

.HeroVisual-code {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-window-bg);
  box-shadow: var(--vp-landing-shadow);
}

.HeroVisual-bar {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding-block: 0.625rem;
  padding-inline: 0.875rem;
  border-bottom: 1px solid var(--vp-landing-border);
  background-color: var(--vp-landing-window-bar);
}

.HeroVisual-dots {
  display: inline-flex;
  gap: 0.3rem;
}

.HeroVisual-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 999px;
  background-color: var(--vp-landing-accent-border);
}

.HeroVisual-dot:nth-child(2) {
  background-color: var(--vp-landing-dot);
}

.HeroVisual-dot:nth-child(3) {
  background-color: var(--vp-landing-border);
}

.HeroVisual-windowTitle {
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  color: var(--vp-landing-text-muted);
}

.HeroVisual-source {
  margin: 0;
  padding: 1.5rem 1.25rem 5.5rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.8125rem;
  line-height: 2;
  color: var(--vp-landing-code-text);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.HeroVisual-source code {
  font-family: inherit;
  font-size: inherit;
  color: inherit;
}

.HeroVisual-comment {
  color: var(--vp-landing-text-muted);
}

.HeroVisual-tag {
  color: var(--vp-landing-accent-text);
  font-weight: 600;
}

.HeroVisual-glow {
  position: absolute;
  inset-block-end: -40%;
  inset-inline-start: -10%;
  width: 70%;
  height: 90%;
  border-radius: 999px;
  background: radial-gradient(
    circle,
    var(--vp-landing-accent-soft),
    transparent 70%
  );
  pointer-events: none;
}

.HeroVisual-preview {
  position: absolute;
  inset-block-end: 0;
  inset-inline-end: 0;
  z-index: 2;
  width: min(15rem, 72%);
  padding: 0.75rem 0.875rem 0.875rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius);
  background-color: var(--vp-landing-surface);
  box-shadow: var(--vp-landing-shadow);
}

.HeroVisual-previewHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--vp-landing-text-muted);
}

.HeroVisual-status {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-weight: 500;
  color: var(--vp-landing-accent-text);
}

.HeroVisual-statusDot {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 999px;
  background-color: currentColor;
}

.HeroVisual-previewBody {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.625rem;
  margin-top: 0.75rem;
}

.HeroVisual-previewName {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--vp-landing-text);
}

@media (min-width: 60rem) {
  .HeroVisual {
    margin-inline: 0 auto;
    padding: 2.5rem 0.5rem 2.5rem 0;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .HeroVisual-preview {
    transition: transform 0.18s;
  }

  .HeroVisual-preview:hover {
    transform: translateY(-2px);
  }
}
</style>
