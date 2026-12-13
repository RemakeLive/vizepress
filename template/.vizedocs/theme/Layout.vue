<script setup lang="ts">
import { useData, withBase } from '<%= packageName %>'

// Access the active locale and page metadata in a custom Vize Docs layout.
const { site, frontmatter } = useData()
</script>

<template>
  <div v-if="frontmatter.home">
    <h1>{{ site.title }}</h1>
    <p>{{ site.description }}</p>
    <ul>
      <li><a :href="withBase('/markdown-examples.html')">Markdown Examples</a></li>
      <li><a :href="withBase('/api-examples.html')">API Examples</a></li>
    </ul>
  </div>
  <div v-else>
    <a :href="withBase('/')">Home</a>
    <Content />
  </div>
</template>
