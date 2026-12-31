import assert from 'node:assert/strict'
import { test } from 'node:test'
import { serializeFunctions } from '../src/node/utils/fnSerialize.ts'

test('a property named f preserves a regular function expression', () => {
  const functions: string[] = []
  const f = function (value: number) { return value + 1 }
  assert.deepEqual(serializeFunctions({ f }, functions), { f: '_vp-fn_0' })
  assert.equal(functions[0], '(' + f.toString() + ')')
})

test('an arrow parameter matching the property name is preserved', () => {
  const functions: string[] = []
  const callback = (value: number) => value + 1
  serializeFunctions({ value: callback }, functions)
  assert.equal(functions[0], '(' + callback.toString() + ')')
})

test('object methods still become callable function expressions', () => {
  const functions: string[] = []
  serializeFunctions({
    format(value: number) { return String(value) },
    async load() { return 1 }
  }, functions)
  assert.match(functions[0]!, /^\(function\(/)
  assert.match(functions[1]!, /^\(async function\(/)
})
