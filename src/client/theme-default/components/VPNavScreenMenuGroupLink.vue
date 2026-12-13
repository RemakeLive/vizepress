<script setup lang="ts">
import type { DefaultTheme } from '@tiktools/vize-docs/theme'
import VPNavMenuLink from './VPNavMenuLink.vue'

defineProps<{ item: DefaultTheme.NavItemWithLink }>()
</script>

<template>
  <VPNavMenuLink class="VPNavScreenMenuGroupLink" :item screen />
</template>
