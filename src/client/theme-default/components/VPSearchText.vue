<script setup lang="ts">
import { highlightText } from '../support/search-preview'
defineProps<{ text: string; terms: string[] }>()
</script>

<template>
  <span class="text" dir="auto">
    <template v-for="(part, i) in highlightText(text, terms)" :key="i">
      <mark v-if="part.marked">{{ part.value }}</mark>
      <template v-else>{{ part.value }}</template>
    </template>
  </span>
</template>
