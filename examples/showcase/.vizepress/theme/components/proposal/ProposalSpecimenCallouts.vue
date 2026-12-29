<template>
  <div class="ProposalCallouts">
    <div class="ProposalCallout ProposalCallout--tip">
      <p class="ProposalCallout-title">Example</p>
      <p class="ProposalCallout-body">
        Place a short suggestion beside the step where a reader needs it.
      </p>
    </div>

    <div class="ProposalCallout ProposalCallout--warning">
      <p class="ProposalCallout-title">Check the base</p>
      <p class="ProposalCallout-body">
        A project hosted at <code class="ProposalCallout-code">/manual/</code>
        needs the same base in development and production.
      </p>
    </div>

    <details class="ProposalCallout ProposalCallout--details">
      <summary class="ProposalCallout-summary">Show the Markdown</summary>
      <pre class="ProposalCallout-source"><code>::: tip Example
Use the same base for both commands.
:::</code></pre>
    </details>
  </div>
</template>

<style scoped>
.ProposalCallouts {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  min-width: 0;
}

.ProposalCallout {
  margin: 0;
  padding-block: 0.75rem;
  padding-inline: 0.85rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius-sm, 8px);
  background-color: var(--vp-landing-surface-raised);
}

.ProposalCallout--tip {
  border-color: var(--vp-landing-accent-border);
  background-color: var(--vp-landing-accent-soft);
}

.ProposalCallout--warning {
  border-color: var(--vp-landing-border);
  background-color: var(--vp-c-warning-soft);
}

.ProposalCallout-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 650;
  line-height: 1.4;
  color: var(--vp-landing-text);
}

.ProposalCallout--tip .ProposalCallout-title {
  color: var(--vp-landing-accent-text);
}

.ProposalCallout--warning .ProposalCallout-title {
  color: var(--vp-c-warning-1);
}

.ProposalCallout-body {
  margin: 0.3rem 0 0;
  font-size: 0.875rem;
  line-height: 1.55;
  color: var(--vp-landing-text);
  text-wrap: pretty;
}

.ProposalCallout-code {
  padding: 0.08rem 0.35rem;
  border-radius: 5px;
  background-color: var(--vp-landing-code-bg);
  color: var(--vp-landing-code-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.82em;
}

.ProposalCallout-summary {
  cursor: pointer;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.5;
  color: var(--vp-landing-text);
}

.ProposalCallout-summary:focus-visible {
  outline: 2px solid var(--vp-landing-focus);
  outline-offset: 3px;
}

.ProposalCallout-source {
  margin: 0.55rem 0 0;
  padding-block: 0.65rem;
  padding-inline: 0.75rem;
  overflow: hidden;
  border-radius: 6px;
  background-color: var(--vp-stage);
  color: var(--vp-stage-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.72rem;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.ProposalCallout-source code {
  font-family: inherit;
  font-size: inherit;
  color: inherit;
}
</style>
