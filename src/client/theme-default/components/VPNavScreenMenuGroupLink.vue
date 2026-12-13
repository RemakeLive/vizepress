<script setup lang="ts">
import type { DefaultTheme } from '@remakelive/vizepress/theme'
import VPNavMenuLink from './VPNavMenuLink.vue'

defineProps<{ item: DefaultTheme.NavItemWithLink }>()
</script>

<template>
  <VPNavMenuLink class="VPNavScreenMenuGroupLink" :item screen />
</template>
