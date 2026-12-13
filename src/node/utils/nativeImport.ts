import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const require = createRequire(import.meta.url)

// A Vite module runner rewrites dynamic imports and cannot load a temporary
// SSR bundle with relative page imports. Use Node's loader when possible.
export async function nativeImport<Module = unknown>(file: string): Promise<Module> {
  try {
    return require(file)
  } catch (e) {
    // require() cannot load modules that use top-level await - fall back to
    // a plain dynamic import, which only misbehaves inside a module runner
    if (e instanceof Error && 'code' in e && e.code === 'ERR_REQUIRE_ASYNC_MODULE') {
      return import(pathToFileURL(file).href)
    }
    throw e
  }
}
