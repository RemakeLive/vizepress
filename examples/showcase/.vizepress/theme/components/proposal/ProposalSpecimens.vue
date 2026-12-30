<script setup lang="ts">
import type { Component } from 'vue'

import { specimens, specimensSection } from './proposalContent'
import type { SpecimenMeta } from './proposalContent'
import ProposalSpecimenCallouts from './ProposalSpecimenCallouts.vue'
import ProposalSpecimenCodeGroup from './ProposalSpecimenCodeGroup.vue'
import ProposalSpecimenDiff from './ProposalSpecimenDiff.vue'
import ProposalSpecimenExports from './ProposalSpecimenExports.vue'
import ProposalSpecimenMath from './ProposalSpecimenMath.vue'
import ProposalSpecimenPlate from './ProposalSpecimenPlate.vue'
import ProposalSpecimenSearch from './ProposalSpecimenSearch.vue'
import ProposalSpecimenTable from './ProposalSpecimenTable.vue'

const specimenBlocks: Record<SpecimenMeta['id'], Component> = {
  callouts: ProposalSpecimenCallouts,
  'code-group': ProposalSpecimenCodeGroup,
  diff: ProposalSpecimenDiff,
  table: ProposalSpecimenTable,
  math: ProposalSpecimenMath,
  search: ProposalSpecimenSearch,
  exports: ProposalSpecimenExports,
}
</script>

<template>
  <section class="ProposalSpecimens" aria-labelledby="proposal-specimens-title">
    <div class="proposal-container">
      <header class="proposal-section-head">
        <p class="proposal-kicker">{{ specimensSection.kicker }}</p>
        <h2 id="proposal-specimens-title" class="proposal-section-title">
          {{ specimensSection.title }}
        </h2>
        <p class="proposal-section-lead">{{ specimensSection.lead }}</p>
      </header>

      <div class="ProposalSpecimens-grid">
        <ProposalSpecimenPlate
          v-for="item in specimens"
          :key="item.id"
          :class="`ProposalSpecimens-span-${item.span}`"
          :kicker="item.kicker"
          :title="item.title"
          :description="item.description"
          :href="item.href"
          :link-label="item.linkLabel"
          :tone="item.tone"
        >
          <component :is="specimenBlocks[item.id]" />
        </ProposalSpecimenPlate>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ProposalSpecimens {
  padding-block: 1rem 3.5rem;
  border-block: 1px solid var(--vp-landing-border);
  background: var(--vp-landing-section-demo-gradient);
}

.ProposalSpecimens-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.75rem;
  margin-top: 2rem;
}

@media (min-width: 60rem) {
  .ProposalSpecimens {
    padding-block: 1rem 4.25rem;
  }

  .ProposalSpecimens-grid {
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 1.75rem 1.25rem;
    margin-top: 2.25rem;
  }

  .ProposalSpecimens-span-4 {
    grid-column: span 4;
  }

  .ProposalSpecimens-span-5 {
    grid-column: span 5;
  }

  .ProposalSpecimens-span-6 {
    grid-column: span 6;
  }

  .ProposalSpecimens-span-7 {
    grid-column: span 7;
  }
}
</style>
