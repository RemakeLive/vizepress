<script setup lang="ts">
import { VPLink } from '@remakelive/vizepress/theme'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    href: string
    variant?: 'primary' | 'outline' | 'text' | 'chip' | 'stage'
    external?: boolean
    arrow?: boolean
  }>(),
  {
    variant: 'primary',
    external: undefined,
    arrow: true,
  },
)

const isExternal = computed(
  () => props.external ?? /^https?:\/\//.test(props.href),
)
const showArrow = computed(
  () =>
    props.arrow &&
    (props.variant === 'primary' ||
      props.variant === 'outline' ||
      props.variant === 'text' ||
      props.variant === 'stage'),
)
</script>

<template>
  <VPLink
    class="LandingAction"
    :class="[variant, { external: isExternal }]"
    :href="href"
    :external="external"
    :no-icon="true"
  >
    <slot />
    <span
      v-if="showArrow"
      class="LandingAction-arrow vpi-arrow-right"
      aria-hidden="true"
    />
  </VPLink>
</template>
