<script setup lang="ts">
import CapabilitySection from './CapabilitySection.vue'
import AcceptanceStrip from './AcceptanceStrip.vue'
import LandingHero from './LandingHero.vue'
import QuickStartCards from './QuickStartCards.vue'
</script>

<template>
  <div class="VPLanding">
    <LandingHero />
    <QuickStartCards />
    <CapabilitySection />
    <AcceptanceStrip />
  </div>
</template>

<style scoped>
.VPLanding {
  overflow-x: clip;
  padding-bottom: 3rem;
  background-color: var(--vp-landing-surface);
  color: var(--vp-landing-text);
}

@media (min-width: 60rem) {
  .VPLanding {
    padding-bottom: 4rem;
  }
}
</style>
