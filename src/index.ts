export * from './node/index.js'
import { build, createServer, resolveConfig, serve } from './node/index.js'

export interface Options {
  root?: string | undefined
  base?: string | undefined
  port?: number | undefined
}

export async function buildSite({ root, base }: Options = {}) {
  let dist = ''
  let pages = 0
  await build(root, {
    ...(base ? { base } : {}),
    onAfterConfigResolve(config) {
      pages = config.pages.length
      dist = config.outDir
    },
  })
  return { dist, pages }
}

export async function devSite({ root, base, port }: Options = {}) {
  const config = await resolveConfig(root)
  const server = await createServer(
    root,
    {
      host: '127.0.0.1',
      ...(base ? { base } : {}),
      ...(port === undefined ? {} : { port }),
    },
    undefined,
    config,
  )
  await server.listen()
  return server
}

export async function previewSite({ root, base, port }: Options = {}) {
  const { server } = await serve({
    ...(root === undefined ? {} : { root }),
    ...(base === undefined ? {} : { base }),
    ...(port === undefined ? {} : { port }),
  })
  return {
    httpServer: server,
    close: () =>
      new Promise<void>((done, fail) =>
        server.close((error) => (error ? fail(error) : done())),
      ),
  }
}
