# Runtime API Examples

Use `useData()` inside a Vue component or a Markdown page to read the current route's metadata. The values update when readers navigate between pages.

```vue
<script setup lang="ts">
import { useData } from '<%= packageName %>'

const { page, site } = useData()
</script>

<template>
  <p>{{ page.title }} · {{ site.title }}</p>
</template>
```

<script setup lang="ts">
import { useData } from '<%= packageName %>'

const { page, site } = useData()
</script>

## Live result

{{ page.title }} · {{ site.title }}

Change the heading at the top of this file and save it. The page title above will reflect your edit.
