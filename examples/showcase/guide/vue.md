# Vue components

<script setup lang="ts">
import Counter from '../components/Counter.vue'
import Stepper from '../components/Stepper.vue'
</script>

VizePress renders every page to static HTML ahead of time. On the client the app hydrates that markup, and the Vue components you embed become interactive. A guide can therefore show a working example beside the instructions that explain it.

Import a component in a `<script setup>` block and place it anywhere in the page.

## Props and slots

This example passes a numeric prop to the component. A named slot receives the current count. Click **Add one** and then **Reset**.

<Stepper :initial="3">
  <template #label="{ count }">
    <strong>Count: {{ count }}</strong>
  </template>
</Stepper>

The component reads its starting value from `:initial`, increments on each click and resets to that value. The `#label` slot renders the current count where the example puts it.

## Markdown source

```vue
<Stepper :initial="3">
  <template #label="{ count }">
    <strong>Count: {{ count }}</strong>
  </template>
</Stepper>
```

## A second live component

Props work the same way on any component. This counter receives a starting value and manages its own state.

<Counter :start="10" />

```vue
<Counter :start="10" />
```

Both examples hydrate in place. Reloading the page restores the initial values, so every reader starts from the same state.

## Component source

This snippet comes directly from the component used above.

<<< ../components/Stepper.vue

Ready for the API details? Read the [CLI and API reference](../reference.md), or set the [base path](./configuration.md#base-paths) for a site hosted under a subpath.
