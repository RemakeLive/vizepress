# Vue components

<script setup lang="ts">
import Stepper from '../components/Stepper.vue'
</script>

## Props and slots

This example passes a numeric prop to the component. A named slot receives the current count. Click **Add one** and then **Reset**.

<Stepper :initial="3">
  <template #label="{ count }">
    <strong>Count: {{ count }}</strong>
  </template>
</Stepper>

## Markdown source

```vue
<Stepper :initial="3">
  <template #label="{ count }">
    <strong>Count: {{ count }}</strong>
  </template>
</Stepper>
```

## Component source

This snippet comes directly from the component used above.

<<< ../components/Stepper.vue
