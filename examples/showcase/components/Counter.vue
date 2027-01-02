<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  start?: number
  initial?: number
}>()

const count = ref(props.start ?? props.initial ?? 0)
</script>

<template>
  <div class="Counter">
    <button
      type="button"
      class="Counter-button"
      aria-label="Decrease counter"
      @click="count--"
    >
      −
    </button>
    <output class="Counter-value">{{ count }}</output>
    <button
      type="button"
      class="Counter-button"
      aria-label="Increase counter"
      @click="count++"
    >
      +
    </button>
  </div>
</template>

<style scoped>
.Counter {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.Counter-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 1px solid var(--vp-landing-border, var(--vp-c-divider));
  border-radius: var(--vp-landing-radius-sm, 8px);
  background-color: var(--vp-landing-surface-raised, var(--vp-c-bg-soft));
  font-family: var(--vp-font-family-mono);
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1;
  color: var(--vp-landing-accent-text, var(--vp-c-brand-1));
  transition:
    background-color 0.18s,
    border-color 0.18s;
}

.Counter-button:hover {
  border-color: var(--vp-landing-accent-border, var(--vp-c-brand-1));
  background-color: var(--vp-landing-accent-soft, var(--vp-c-brand-soft));
}

.Counter-value {
  min-width: 1.5rem;
  text-align: center;
  font-family: var(--vp-font-family-mono);
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--vp-landing-text, var(--vp-c-text-1));
}
</style>
