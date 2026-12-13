import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parse } from 'vue/compiler-sfc'
import { bindMedia } from '../src/node/assets.ts'

test('static media imports retain fragments, dynamic bindings and script language', () => {
  const source = `<script setup lang="ts">const photo = 'image'</script>
<template>
  <img src="/logo.svg" /><img src="/logo.svg" /><img :src="photo" />
  <svg><use href="./icons.svg#copy" /></svg>
  <video poster="../frame.jpg" src="https://example.org/demo.mp4" />
</template>`
  const output = bindMedia(source)
  assert.deepEqual(parse(output).errors, [])
  assert.equal(output.match(/logo\.svg\?url/g)?.length, 1)
  assert.match(output, /icons\.svg\?url/)
  assert.match(output, /#copy/)
  assert.match(output, /frame\.jpg\?url/)
  assert.match(output, /:src="photo"/)
  assert.match(output, /src="https:\/\/example.org\/demo.mp4"/)
  assert.equal(bindMedia(source, false), source)
})

test('literal Vue code examples remain inert beside live interpolations', () => {
  const output = bindMedia(
    '<template><pre v-pre><code>{{ notLive }}</code></pre><p>{{ count }}</p></template>',
  )
  const { descriptor, errors } = parse(output)
  assert.deepEqual(errors, [])
  assert.equal(descriptor.scriptSetup?.lang, 'ts')
  assert.match(descriptor.scriptSetup?.content ?? '', /notLive/)
  assert.doesNotMatch(descriptor.template?.content ?? '', /notLive/)
  assert.match(descriptor.template?.content ?? '', /{{ count }}/)
})
