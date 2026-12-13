# Markdown Extension Examples

## Highlight a line

Add line numbers in braces after the language name. Shiki will highlight those lines in the rendered example.

````md
```ts{2}
function greet(name: string): string {
  return `Welcome, ${name}!`
}
```
````

```ts{2}
function greet(name: string): string {
  return `Welcome, ${name}!`
}
```

## Add a callout

Use a tip to help readers try a step on their own.

```md
::: tip Try it
Edit this file and save it to see a live update.
:::
```

::: tip Try it
Edit this file and save it to see a live update.
:::

Continue to [Runtime API Examples](./api-examples.md) to read metadata in Vue.
