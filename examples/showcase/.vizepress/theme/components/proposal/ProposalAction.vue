<script setup lang="ts">
import { VPLink } from '@remakelive/vizepress/theme'
import { computed } from 'vue'

type ActionVariant =
  | 'primary'
  | 'outline'
  | 'text'
  | 'stageOutline'
  | 'stageText'

const props = withDefaults(
  defineProps<{
    href: string
    variant?: ActionVariant
    external?: boolean
    arrow?: boolean
  }>(),
  {
    variant: 'primary',
    external: undefined,
    arrow: undefined,
  },
)

const showArrow = computed(
  () =>
    props.arrow ??
    (props.variant === 'primary' ||
      props.variant === 'outline' ||
      props.variant === 'stageOutline'),
)
</script>

<template>
  <VPLink
    class="ProposalAction"
    :class="[`ProposalAction--${variant}`, { 'has-arrow': showArrow }]"
    :href="href"
    :external="external"
    :no-icon="true"
  >
    <slot />
    <span v-if="showArrow" class="ProposalAction-arrow" aria-hidden="true">→</span>
  </VPLink>
</template>

<style scoped>
.ProposalAction {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-height: 2.5rem;
  padding-block: 0.45rem;
  padding-inline: 1.1rem;
  border: 1px solid transparent;
  border-radius: var(--vp-landing-radius-sm, 8px);
  font-family: var(--vp-font-family-base);
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  transition:
    background-color 0.18s,
    border-color 0.18s,
    color 0.18s;
}

.ProposalAction-arrow {
  font-family: var(--vp-font-family-mono);
  font-size: 0.9em;
  line-height: 1;
}

.ProposalAction--primary {
  background-color: var(--vp-landing-accent);
  color: var(--vp-landing-on-accent);
}

.ProposalAction--primary:hover {
  background-color: var(--vp-landing-accent-hover);
}

.ProposalAction--outline {
  border-color: var(--vp-landing-accent-border);
  color: var(--vp-landing-accent-text);
}

.ProposalAction--outline:hover {
  background-color: var(--vp-landing-accent-soft);
}

.ProposalAction--text {
  min-height: 2rem;
  padding-inline: 0.35rem;
  color: var(--vp-landing-text-muted);
}

.ProposalAction--text:hover {
  color: var(--vp-landing-accent-text);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.ProposalAction--stageOutline {
  border-color: var(--vp-stage-accent-border);
  color: var(--vp-stage-accent-text);
}

.ProposalAction--stageOutline:hover {
  background-color: var(--vp-stage-accent-soft);
}

.ProposalAction--stageText {
  min-height: 2rem;
  padding-inline: 0.35rem;
  color: var(--vp-stage-accent-text);
}

.ProposalAction--stageText:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

@media (prefers-reduced-motion: reduce) {
  .ProposalAction {
    transition: none;
  }
}
</style>
