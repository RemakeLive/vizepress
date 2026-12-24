<script setup lang="ts">
import DefaultTheme from '@remakelive/vizepress/theme'

import VersionBadge from './components/VersionBadge.vue'
</script>

<template>
  <DefaultTheme.Layout>
    <template #nav-bar-title-after>
      <VersionBadge />
    </template>
  </DefaultTheme.Layout>
</template>
