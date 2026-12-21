import { createServer as createViteServer, type ServerOptions } from 'vite'

import { normalizeSiteBase, resolveConfig, type SiteConfig } from './config.js'
import { disposeSiteRenderers } from './markdown/markdown.js'
import { createVizePressPlugin } from './plugin.js'

const activeServers = new WeakMap<SiteConfig, number>()

function retainSite(config: SiteConfig) {
  activeServers.set(config, (activeServers.get(config) ?? 0) + 1)
  let closed = false
  return () => {
    if (closed) return
    closed = true
    const remaining = activeServers.get(config)! - 1
    if (remaining) activeServers.set(config, remaining)
    else {
      activeServers.delete(config)
      disposeSiteRenderers(config)
    }
  }
}

export async function createServer(
  root: string = process.cwd(), // for backwards compatibility
  serverOptions: ServerOptions & { base?: string } = {},
  restartServer?: () => Promise<void>,
  config?: SiteConfig // new code should pass config directly
) {
  config ??= await resolveConfig(root)

  const { base, ...server } = serverOptions
  if (typeof base === 'string') config.site.base = normalizeSiteBase(base)

  const release = retainSite(config)
  try {
    const plugins = await createVizePressPlugin(
      config,
      undefined,
      undefined,
      undefined,
      undefined,
      restartServer
    )
    return await createViteServer({
      root: config.srcDir,
      base: config.site.base,
      cacheDir: config.cacheDir,
      plugins: [
        ...plugins,
        {
          name: 'vizepress:renderer-cleanup',
          configureServer(devServer) {
            // Vite closes the old bundle during restart, while its replacement
            // still uses this site's renderer. Release on actual server close.
            const close = devServer.close.bind(devServer)
            devServer.close = async () => {
              try {
                await close()
              } finally {
                release()
              }
            }
          }
        }
      ],
      server,
      customLogger: config.logger,
      configFile: config.vite?.configFile
    })
  } catch (error) {
    release()
    throw error
  }
}
