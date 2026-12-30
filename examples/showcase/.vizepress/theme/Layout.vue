<script setup lang="ts">
import DefaultTheme from '@remakelive/vizepress/theme'

import DocEyebrow from './components/DocEyebrow.vue'
import SidebarNote from './components/SidebarNote.vue'
</script>

<template>
  <DefaultTheme.Layout>
    <template #doc-before><DocEyebrow /></template>
    <template #sidebar-nav-after><SidebarNote /></template>
  </DefaultTheme.Layout>
</template>
