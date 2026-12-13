import { hash } from 'node:crypto'
import { constants } from 'node:fs'
import { copyFile, mkdir, writeFile, readFile, realpath } from 'node:fs/promises'
import { dirname, join, relative, isAbsolute, sep, resolve } from 'node:path'
import pMap from 'p-map'
import { accelerators } from './binding.ts'

type Manifest = Record<string, string>
function inside(root: string, file: string) {
  const name = relative(root, file)
  if (!name || name === '..' || name.startsWith('..' + sep) || isAbsolute(name))
    throw Error('Output escapes staging directory')
  return name
}
export class OutputSession {
  private previous: Manifest = Object.create(null)
  readonly manifest: Manifest = Object.create(null)
  readonly pending = new Map<string, string>()
  readonly created = new Set<string>()
  private readonly directories = new Map<string, Promise<unknown>>()
  private readonly native = accelerators()
  private readonly staging: string
  private readonly destination: string
  reused = 0
  written = 0
  constructor(staging: string, destination: string, previous?: Manifest) {
    this.staging = resolve(staging)
    this.destination = resolve(destination)
    if (previous) this.previous = previous
  }
  async emit(entries: { name: string; body: string | Uint8Array }[]) {
    for (let i = 0; i < entries.length; i += 128) {
      const batch = entries.slice(i, i + 128)
      const buffers = batch.map((e) => Buffer.from(e.body))
      const digests =
        this.native?.outputHashes?.(buffers) ?? buffers.map((b) => hash('sha256', b))
      await pMap(
        batch,
        async ({ name }, j) => {
          const target = resolve(this.staging, name)
          const key = inside(this.staging, target)
          if (this.created.has(key)) throw Error('Duplicate output ' + key)
          this.created.add(key)
          const dir = dirname(target)
          if (!this.directories.has(dir))
            this.directories.set(dir, mkdir(dir, { recursive: true }))
          await this.directories.get(dir)
          this.manifest[key] = digests[j]
          if (this.previous[key] === digests[j]) {
            try {
              const old = join(this.destination, key)
              if ((await realpath(old)) === old) {
                await copyFile(old, target, constants.COPYFILE_FICLONE)
                if ((await readFile(target)).equals(buffers[j])) {
                  this.reused++
                  return
                }
              }
            } catch {
              /* Missing or moved output is regenerated below. */
            }
          }
          await writeFile(target, buffers[j])
          this.written++
        },
        { concurrency: 32 },
      )
    }
  }
}
