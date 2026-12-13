#!/usr/bin/env node
import minimist from 'minimist'
import c from 'picocolors'
import { createLogger } from 'vite'

import {
  build,
  createServer,
  disposeMdItInstance,
  resolveConfig,
  serve,
  type ServeOptions,
} from './index.js'
import { init } from './init/init.js'
import { clearCache } from './markdownToVue.js'
import { bindShortcuts } from './shortcuts.js'
import { logVersion } from './utils/logVersion.js'

const argv = minimist<ServeOptions & { force?: boolean }>(process.argv.slice(2))

Object.keys(argv).forEach((key) => {
  if (argv[key] === 'true') {
    argv[key] = true
  } else if (argv[key] === 'false') {
    argv[key] = false
  }
})

const command = argv._[0]
const root = argv._[command ? 1 : 0]
if (
  argv.port !== undefined &&
  (!Number.isInteger(argv.port) || argv.port < 0 || argv.port > 65535)
) {
  logErrorAndExit('Expected --port to be an integer between 0 and 65535.')
}
if (root) {
  argv.root = root
}

let restartPromise: Promise<void> | undefined

if (argv.version || argv.v) {
  logVersion(createLogger())
} else if (argv.help || argv.h || command === 'help') {
  console.log(`Usage: vizepress [command] [root] [options]

  dev       Start the development server (default)
  build     Generate static HTML and assets
  preview   Serve the last build on loopback
  init      Create a TypeScript project

  --base /docs/    Set the site base
  --port 5173      Select a dev or preview port
  --version        Print the package and Vite versions

  Configure new sites in .vizepress/config.ts.
  Existing .vizedocs and .vitepress projects keep their theme and output paths.
  Config order: .vizepress, .vizedocs, .vitepress.`)
} else if (!command || command === 'dev') {
  if (argv.force) {
    delete argv.force
    argv.optimizeDeps = { force: true }
  }

  let config = await resolveConfig(root, 'serve').catch(
    logErrorAndExit.bind(null, `failed to resolve config. error:`),
  )
  const createDevServer = async (isRestart = true) => {
    const server = await createServer(root, argv, restartServer, config)
    function restartServer() {
      if (!restartPromise) {
        restartPromise = (async () => {
          try {
            config = await resolveConfig(root, 'serve')
          } catch (err) {
            logError(`failed to resolve config. error:`, err)
            return
          }
          disposeMdItInstance()
          clearCache()
          await server.close()
          await createDevServer()
        })().finally(() => {
          restartPromise = undefined
        })
      }
      return restartPromise
    }
    await server.listen(undefined, isRestart)
    logVersion(server.config.logger)
    server.printUrls()
    bindShortcuts(server, restartServer)
  }
  await createDevServer(false).catch(
    logErrorAndExit.bind(null, `failed to start server. error:`),
  )
} else if (command === 'init') {
  createLogger().info('', { clear: true })
  await init(argv.root).catch(logErrorAndExit.bind(null, 'Initialization failed.'))
} else {
  if (command === 'build') {
    await build(root, argv).catch(logErrorAndExit.bind(null, `build error:`))
  } else if (command === 'serve' || command === 'preview') {
    await serve(argv).catch(logErrorAndExit.bind(null, `failed to start server. error:`))
  } else {
    logErrorAndExit(`unknown command "${command}".`)
  }
}

function logErrorAndExit(message: string, err?: unknown): never {
  logError(message, err)
  process.exit(1)
}

function logError(message: string, err?: unknown) {
  const logger = createLogger()
  logger.error(
    [c.red(message), err instanceof Error ? (err.stack ?? err.message) : err]
      .filter(Boolean)
      .join('\n'),
  )
}
