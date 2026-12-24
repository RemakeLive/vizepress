<script setup lang="ts">
import CapabilitiesPanel from './CapabilitiesPanel.vue'
import DeveloperHighlights from './DeveloperHighlights.vue'
</script>

<template>
  <section class="Capabilities" aria-label="Capabilities and developer highlights">
    <div class="landing-container Capabilities-grid">
      <CapabilitiesPanel />
      <DeveloperHighlights />
    </div>
  </section>
</template>

<style scoped>
.Capabilities {
  padding-block: 1rem 3rem;
}

.Capabilities-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2rem;
}

@media (min-width: 60rem) {
  .Capabilities {
    padding-block: 1rem 4rem;
  }

  .Capabilities-grid {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
    gap: 2.5rem;
    align-items: start;
  }
}
</style>
