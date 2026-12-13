<script setup lang="ts">
import type { DefaultTheme } from 'vitepress/theme'
import VPNavMenuGroup from './VPNavMenuGroup.vue'

defineProps<{
  text: string
  items: DefaultTheme.NavItemWithChildren['items']
}>()
</script>

<template>
  <VPNavMenuGroup :item="{ text, items }" screen />
</template>
