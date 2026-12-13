<script setup lang="ts">
import { ref } from 'vue'
const props = defineProps<{ initial: number }>()
const count = ref(props.initial)
</script>

<template>
  <div class="stepper">
    <slot name="label" :count="count" />
    <button type="button" @click="count++">Add one</button>
    <button type="button" @click="count = initial">Reset</button>
  </div>
</template>

<style scoped>
.stepper {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding: 1.25rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
}
button {
  padding: 0.35rem 0.9rem;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  border-radius: 8px;
  font-weight: 600;
}
</style>
