<script setup lang="ts">
import type { DefaultTheme } from '@tiktools/vize-docs/theme'
import VPNavMenuGroup from './VPNavMenuGroup.vue'

defineProps<{ item: DefaultTheme.NavItemWithChildren }>()
</script>

<template>
  <VPNavMenuGroup :item />
</template>
