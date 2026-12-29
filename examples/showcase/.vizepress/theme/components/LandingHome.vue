<script setup lang="ts">
import AcceptanceStrip from './AcceptanceStrip.vue'
import LandingHero from './LandingHero.vue'
import SpecimenShowcase from './SpecimenShowcase.vue'
import StartSection from './StartSection.vue'
</script>

<template>
  <div class="VPLanding">
    <LandingHero />
    <SpecimenShowcase />
    <StartSection />
    <AcceptanceStrip />
  </div>
</template>

<style scoped>
.VPLanding {
  overflow-x: clip;
  padding-bottom: 3rem;
  background-color: var(--vp-landing-bg);
  color: var(--vp-landing-text);
}

@media (min-width: 60rem) {
  .VPLanding {
    padding-bottom: 4rem;
  }
}
</style>
