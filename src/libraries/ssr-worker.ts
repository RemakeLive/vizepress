import { parentPort, workerData } from 'node:worker_threads'
import { pathToFileURL } from 'node:url'

const port = parentPort!
const { render }: { render: (route: string) => Promise<Record<string, unknown>> } =
  await import(pathToFileURL(workerData).href)
port.on('message', async (routes: string[]) => {
  try {
    const contexts: unknown[] = []
    for (const path of routes) {
      // Vue's internal watcher handles and teleport buffers cannot cross threads.
      const { content, vpIcons, teleports } = await render(path)
      contexts.push({ content, vpIcons, teleports })
    }
    port.postMessage(contexts)
  } catch (error) {
    if (process.env.VIZEDOCS_PROFILE) console.warn(error)
    // The main thread can run themes with non-cloneable context or process state.
    port.postMessage(null)
  }
})
