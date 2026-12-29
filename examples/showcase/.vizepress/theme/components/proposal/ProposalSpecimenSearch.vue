<template>
  <div
    class="ProposalSearch"
    role="img"
    aria-label="Example local search results for base paths and the development server"
  >
    <div class="ProposalSearch-field" aria-hidden="true">
      <span class="ProposalSearch-icon">⌕</span>
      <span class="ProposalSearch-placeholder">Search docs</span>
      <kbd class="ProposalSearch-kbd">Ctrl K</kbd>
    </div>

    <ul class="ProposalSearch-results" role="list" aria-hidden="true">
      <li class="ProposalSearch-result">
        <p class="ProposalSearch-section">Site configuration</p>
        <p class="ProposalSearch-heading">Base paths</p>
        <p class="ProposalSearch-excerpt">
          For a site served at /manual/, put the
          <mark class="ProposalSearch-mark">base</mark> in the configuration. The
          renderer adds the base.
        </p>
      </li>
      <li class="ProposalSearch-result">
        <p class="ProposalSearch-section">Getting started</p>
        <p class="ProposalSearch-heading">Start the server</p>
        <p class="ProposalSearch-excerpt">
          Press Ctrl+K or Command+K, search for
          <mark class="ProposalSearch-mark">installation</mark> and press Enter.
        </p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.ProposalSearch {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  min-width: 0;
}

.ProposalSearch-field {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-block: 0.45rem;
  padding-inline: 0.65rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius-sm, 8px);
  background-color: var(--vp-landing-surface-raised);
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
}

.ProposalSearch-icon {
  flex: none;
  font-size: 0.95rem;
  line-height: 1;
}

.ProposalSearch-placeholder {
  min-width: 0;
  flex: 1;
}

.ProposalSearch-kbd {
  flex: none;
  padding: 0 0.3rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: 4px;
  background-color: var(--vp-landing-surface);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
}

.ProposalSearch-results {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ProposalSearch-result {
  padding-block: 0.55rem 0.6rem;
  padding-inline: 0.65rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: var(--vp-landing-radius-sm, 8px);
  background-color: var(--vp-landing-surface);
}

.ProposalSearch-result:first-child {
  border-color: var(--vp-landing-accent-border);
  background-color: var(--vp-landing-accent-soft);
}

.ProposalSearch-section {
  margin: 0;
  font-family: var(--vp-font-family-mono);
  font-size: 0.625rem;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--vp-landing-text-muted);
}

.ProposalSearch-heading {
  margin: 0.15rem 0 0;
  font-size: 0.8125rem;
  font-weight: 650;
  line-height: 1.4;
  color: var(--vp-landing-text);
}

.ProposalSearch-excerpt {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--vp-landing-text-muted);
  text-wrap: pretty;
}

.ProposalSearch-mark {
  padding: 0 0.1rem;
  border-radius: 2px;
  background-color: var(--vp-landing-accent-soft);
  color: inherit;
}
</style>
