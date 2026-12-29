<template>
  <div class="ProposalMath">
    <p
      class="ProposalMath-inline"
      role="math"
      aria-label="a squared plus b squared equals c squared"
    >
      <span aria-hidden="true">a<sup>2</sup> + b<sup>2</sup> = c<sup>2</sup></span>
    </p>

    <div
      class="ProposalMath-block"
      role="math"
      aria-label="Sum from k equals 1 to n of k equals n times n plus 1, divided by 2"
    >
      <span class="ProposalMath-sum" aria-hidden="true">
        ∑
        <span class="ProposalMath-limits"><span>n</span><span>k=1</span></span>
      </span>
      <span class="ProposalMath-term" aria-hidden="true">k =</span>
      <span class="ProposalMath-fraction" aria-hidden="true">
        <span class="ProposalMath-numerator">n(n+1)</span>
        <span class="ProposalMath-denominator">2</span>
      </span>
    </div>

    <div class="ProposalMath-sources">
      <code class="ProposalMath-source">$a^2+b^2=c^2$</code>
      <code class="ProposalMath-source"
        >$$\sum_{k=1}^n k = \frac{n(n+1)}{2}$$</code
      >
    </div>
  </div>
</template>

<style scoped>
.ProposalMath {
  min-width: 0;
}

.ProposalMath-inline {
  margin: 0;
  font-family:
    'Cambria Math', 'STIX Two Math', Georgia, 'Times New Roman', serif;
  font-size: 1.05rem;
  line-height: 1.5;
  color: var(--vp-landing-text);
}

.ProposalMath-inline sup {
  font-size: 0.7em;
}

.ProposalMath-block {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 0.75rem;
  padding-block: 0.85rem;
  padding-inline: 0.9rem;
  border: 1px solid var(--vp-landing-border);
  border-radius: 10px;
  background-color: var(--vp-landing-surface-raised);
  color: var(--vp-landing-text);
  font-family:
    'Cambria Math', 'STIX Two Math', Georgia, 'Times New Roman', serif;
  font-size: 1rem;
  line-height: 1.2;
}

.ProposalMath-sum {
  display: inline-flex;
  align-items: center;
  font-size: 1.65rem;
  line-height: 1;
}

.ProposalMath-limits {
  display: inline-flex;
  flex-direction: column;
  margin-inline-start: 0.15rem;
  font-size: 0.42em;
  line-height: 1.15;
  text-align: center;
}

.ProposalMath-term {
  font-size: 0.95em;
}

.ProposalMath-fraction {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.15;
}

.ProposalMath-numerator {
  padding-inline: 0.25rem;
  padding-bottom: 0.12rem;
  border-bottom: 1px solid currentColor;
}

.ProposalMath-denominator {
  padding-top: 0.12rem;
}

.ProposalMath-sources {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.65rem;
}

.ProposalMath-source {
  padding: 0.12rem 0.4rem;
  border-radius: 5px;
  background-color: var(--vp-landing-code-bg);
  color: var(--vp-landing-code-text);
  font-family: var(--vp-font-family-mono);
  font-size: 0.6875rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
</style>
