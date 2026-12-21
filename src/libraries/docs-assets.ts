import { outputPath } from './outputPath.ts'
import { accelerators } from './binding.ts'
import { execFile } from 'node:child_process'
import { hash } from 'node:crypto'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, relative, isAbsolute, sep } from 'node:path'
import {
  readFile,
  writeFile,
  mkdir,
  mkdtemp,
  rm,
  readdir,
  link,
  rename,
} from 'node:fs/promises'
import { promisify } from 'node:util'
import { gzip, brotliCompress, constants } from 'node:zlib'
import pMap from 'p-map'

export interface AssetOptions {
  images?: {
    files: string[]
    widths: number[]
    formats: ('webp' | 'avif')[]
    sizes?: string
  }
  svg?: string[]
  fonts?: { file: string; family: string; text: string }[]
  precompress?: ('gzip' | 'br')[]
  deduplicate?: boolean
}
export interface Sources {
  sizes: string
  sets: { type: string; srcset: string }[]
}
interface Converter {
  metadata(): Promise<{ width?: number; pages?: number; orientation?: number }>
  resize(width: number): Converter
  toFormat(format: 'webp' | 'avif'): Converter
  toBuffer(): Promise<Buffer>
}
function local(root: string, id: string) {
  const path = resolve(root, id)
  const rel = relative(root, path)
  if (!rel || rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel))
    throw Error('Invalid public asset ' + id)
  return path
}
export async function prepareAssets(
  root: string,
  publicDir: string,
  base: string,
  dir: string,
  options: AssetOptions,
) {
  const require = createRequire(join(resolve(root), 'package.json'))
  const files = new Map<string, Buffer>()
  const responsive: Record<string, Sources> = Object.create(null)
  const styles: string[] = []
  if ((options.images || options.fonts?.length) && !/^\/(?!\/)/.test(base))
    throw Error('Generated media requires an absolute site base path')
  function add(data: Buffer, ext: string) {
    const name = dir + '/optimized/' + hash('sha256', data).slice(0, 24) + '.' + ext
    files.set(name, data)
    return base + name
  }
  if (options.images) {
    const sharp: (data: Buffer) => Converter = require('sharp')
    const { widths, formats, sizes = '100vw' } = options.images
    if (widths.some((n) => !Number.isSafeInteger(n) || n < 1 || n > 16384))
      throw Error('Invalid responsive width')
    for (const id of options.images.files) {
      const data = await readFile(local(publicDir, id))
      const { width, pages, orientation } = await sharp(data).metadata()
      if (!width || (pages ?? 1) > 1 || (orientation ?? 1) !== 1) continue
      const sets: Sources['sets'] = []
      for (const format of new Set(formats)) {
        const candidates = []
        for (const size of new Set(
          widths.map((n) => Math.min(n, width)).sort((a, b) => a - b),
        )) {
          const bytes = await sharp(data).resize(size).toFormat(format).toBuffer()
          candidates.push(add(bytes, format) + ' ' + size + 'w')
        }
        if (candidates.length)
          sets.push({ type: 'image/' + format, srcset: candidates.join(', ') })
      }
      if (sets.length) responsive['/' + id] = { sets, sizes }
    }
  }
  for (const { file, family, text } of options.fonts ?? []) {
    if (!/^[a-zA-Z0-9 _-]+$/.test(family) || !text) throw Error('Invalid font subset')
    const tmp = await mkdtemp(join(tmpdir(), 'docs-font-'))
    try {
      const dest = join(tmp, 'subset.woff2')
      const chars = join(tmp, 'chars.txt')
      await writeFile(chars, text)
      await promisify(execFile)('pyftsubset', [
        local(publicDir, file),
        '--text-file=' + chars,
        '--flavor=woff2',
        '--output-file=' + dest,
      ])
      const url = add(await readFile(dest), 'woff2')
      styles.push(
        '@font-face{font-family:"' +
          family +
          '";src:url("' +
          encodeURI(url) +
          '") format("woff2");font-display:swap}',
      )
    } finally {
      await rm(tmp, { recursive: true, force: true })
    }
  }
  return {
    responsive,
    styles,
    async emit(out: string) {
      for (const [file, data] of files) {
        const target = outputPath(out, file)
        await mkdir(dirname(target), { recursive: true })
        await writeFile(target, data, { flag: 'wx' })
      }
      for (const file of options.svg ?? []) {
        if (!file.endsWith('.svg')) throw Error('Expected an SVG file')
        const target = outputPath(out, file)
        const input = await readFile(target, 'utf8')
        const svgo: {
          optimize: (svg: string, opts: unknown) => { data: string }
        } = require('svgo')
        const optimized = svgo.optimize(input, {
          plugins: [
            'removeComments',
            'removeMetadata',
            'cleanupAttrs',
            'removeEmptyAttrs',
            'cleanupNumericValues',
          ],
        }).data
        if (Buffer.byteLength(optimized) < Buffer.byteLength(input))
          await writeFile(target, optimized)
      }
    },
  }
}

export async function finishAssets(root: string, options: AssetOptions) {
  if (!options.precompress?.length && !options.deduplicate) return
  const files = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name))
    .sort()
  const native = accelerators()
  const seen = new Map<string, string>()
  const temp = await mkdtemp(join(root, '.dedup-'))
  try {
    await pMap(
      files,
      async (file, i) => {
        const body = await readFile(file)
        const fingerprint = native?.outputHashes?.([body])[0] ?? hash('sha256', body)
        const previous = seen.get(fingerprint)
        if (!previous) seen.set(fingerprint, file)
        else if (options.deduplicate) {
          // Only link identical files within the completed staging tree.
          const copy = join(temp, String(i))
          if (
            await link(previous, copy).then(
              () => true,
              () => false,
            )
          )
            await rename(copy, file)
        }
        if (body.length < 512 || !/[.](?:html|js|css|svg|xml|md|json|txt)$/.test(file))
          return
        for (const format of new Set(options.precompress)) {
          const zipped =
            native?.precompress?.(body, format) ??
            (format === 'gzip'
              ? await promisify(gzip)(body, { level: 6 })
              : await promisify(brotliCompress)(body, {
                  params: { [constants.BROTLI_PARAM_QUALITY]: 5 },
                }))
          if (zipped.length < body.length)
            await writeFile(file + (format === 'gzip' ? '.gz' : '.br'), zipped, {
              flag: 'wx',
            })
        }
      },
      { concurrency: 4 },
    )
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}
