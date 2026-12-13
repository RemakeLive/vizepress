import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { vize } from '@vizejs/vite-plugin'
import { defineConfig } from 'vitest/config'

const dir = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [vize({scanPatterns: ['src/client/**/*.vue']})],
  resolve: {
    alias: [
      { find: '@siteData', replacement: resolve(dir, './shims.ts') },
      { find: 'client', replacement: resolve(dir, '../../src/client') },
      { find: 'node', replacement: resolve(dir, '../../src/node') },
      { find: 'shared', replacement: resolve(dir, '../../src/shared') },
      {
        find: /^(?:vitepress|@tiktools\/vize-docs)$/,
        replacement: resolve(dir, '../../src/client/index.js')
      },
      {
        find: /^(?:vitepress|@tiktools\/vize-docs)\/theme$/,
        replacement: resolve(dir, '../../src/client/theme-default/index.js')
      }
    ]
  },
  test: {
    globals: true, include: ['__tests__/unit/**/*.test.ts'], maxWorkers: 3
  }
})
