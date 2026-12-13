<script setup lang="ts">
import type { Component } from 'vue';
import type { Page, Link } from './types.js';
import { useSearch } from './view.js';
const props = defineProps<{
  page: Page;
  links: Link[];
  base: string;
  components: Record<string, Component>;
}>();
const { query, search, navigation } = useSearch(props);
</script>
<template>
  <div class="layout">
    <nav aria-label="Documentation">
      <input type="search" placeholder="Search" aria-label="Search" v-model="query" @input="search" />
      <a
        v-for="item in navigation"
        :key="item.href"
        :href="item.href"
        :aria-current="item.href === page.href ? 'page' : undefined"
        >{{ item.title }}</a
      >
    </nav>
    <main>
      <template v-for="(part, i) in page.parts" :key="i">
        <component v-if="part.component" :is="components[part.component]" />
        <div v-else v-html="part.html"></div>
      </template>
    </main>
  </div>
</template>
<style>
:root {
  font: 17px/1.65 system-ui;
  color-scheme: light dark;
  --accent: light-dark(#145abc, #84caff);
}
.layout {
  display: grid;
  grid-template-columns: 15rem minmax(0, 46rem);
  gap: 4rem;
  max-width: 68rem;
  margin: 4rem auto;
  padding: 0 1rem;
}
nav a,
nav input {
  display: block;
  padding: 0.45rem;
  width: 100%;
  box-sizing: border-box;
}
a {
  color: var(--accent);
}
nav a {
  text-decoration: none;
}
nav a[aria-current] {
  font-weight: bold;
}
a:hover {
  text-decoration: underline;
}
pre {
  overflow: auto;
  padding: 1rem;
  background: #8882;
  border-radius: 0.6rem;
}
img {
  max-width: 100%;
}
.header-anchor:hover:after,
h2:hover .header-anchor:after {
  content: ' #';
}
@media (max-width: 740px) {
  .layout {
    display: block;
    margin: 1rem auto;
  }
}
</style>
