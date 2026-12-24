<script setup lang="ts">
import { quickStartCards, quickStartSection } from '../landing'
import QuickStartCard from './QuickStartCard.vue'
</script>

<template>
  <section class="QuickStartCards" aria-labelledby="landing-quickstart-title">
    <div class="landing-container">
      <header class="landing-section-header">
        <p class="landing-eyebrow">{{ quickStartSection.eyebrow }}</p>
        <h2 id="landing-quickstart-title" class="landing-section-title">
          {{ quickStartSection.title }}
        </h2>
      </header>
      <ul class="QuickStartCards-grid">
        <li v-for="card in quickStartCards" :key="card.title">
          <QuickStartCard :card="card" />
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.QuickStartCards {
  padding-block: 1rem 3rem;
}

.QuickStartCards-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 60rem) {
  .QuickStartCards {
    padding-block: 1rem 4rem;
  }

  .QuickStartCards-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1.25rem;
  }
}
</style>
