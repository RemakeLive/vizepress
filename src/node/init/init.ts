import fs from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { cancel, confirm, group, intro, outro, select, text } from '@clack/prompts'
import { Eta } from 'eta'
import c from 'picocolors'

import { slash } from '../shared.js'
import { readFile } from '../utils/fs.js'

export const ScaffoldThemeType = {
  Default: 'default theme',
  DefaultCustom: 'default theme + customization',
  Custom: 'custom theme',
} as const

export type ScaffoldThemeType = (typeof ScaffoldThemeType)[keyof typeof ScaffoldThemeType]

export interface ScaffoldOptions {
  root?: string
  srcDir?: string
  title?: string
  description?: string
  theme?: ScaffoldThemeType
  useTs?: true
  injectNpmScripts?: boolean
  addNpmScriptsPrefix?: boolean
  npmScriptsPrefix?: string
}

const getPackageManager = () => {
  const name = process.env?.npm_config_user_agent || 'npm'
  return name.split('/')[0]
}

export async function init(root?: string) {
  intro(c.bold(c.cyan('Welcome to Vize Docs!')))

  const options = await group(
    {
      root: async () => {
        if (root) return root

        return text({
          message: 'Where should Vize Docs initialize the config?',
          initialValue: './',
          defaultValue: './',
          validate() {
            // TODO make sure directory is inside
            return undefined
          },
        })
      },

      srcDir: async ({ results }: any) => {
        return text({
          message: 'Where should Vize Docs look for your markdown files?',
          initialValue: results.root,
          defaultValue: results.root,
        })
      },

      title: async () => {
        return text({
          message: 'Site title:',
          placeholder: 'My Awesome Project',
          defaultValue: 'My Awesome Project',
        })
      },

      description: async () => {
        return text({
          message: 'Site description:',
          placeholder: 'A Vize Docs Site',
          defaultValue: 'A Vize Docs Site',
        })
      },

      theme: async () => {
        return select({
          message: 'Theme:',
          options: [
            {
              value: ScaffoldThemeType.Default,
              label: 'Default Theme',
              hint: 'Out of the box, good-looking docs',
            },
            {
              value: ScaffoldThemeType.DefaultCustom,
              label: 'Default Theme + Customization',
              hint: 'Add custom CSS and layout slots',
            },
            {
              value: ScaffoldThemeType.Custom,
              label: 'Custom Theme',
              hint: 'Build your own or use external',
            },
          ],
        })
      },

      injectNpmScripts: async () => {
        return confirm({
          message: 'Add Vize Docs npm scripts to package.json?',
        })
      },

      addNpmScriptsPrefix: async ({ results }: any) => {
        if (!results.injectNpmScripts) return false

        return confirm({
          message: 'Add a prefix for Vize Docs npm scripts?',
        })
      },

      npmScriptsPrefix: async ({ results }: any) => {
        if (!results.addNpmScriptsPrefix) return 'docs'

        return text({
          message: 'Prefix for Vize Docs npm scripts:',
          placeholder: 'docs',
          defaultValue: 'docs',
        })
      },
    },
    {
      onCancel: () => {
        cancel('Cancelled.')
        process.exit(0)
      },
    },
  )

  outro(await scaffold(options))
}

export async function scaffold({
  root: root_ = './',
  srcDir: srcDir_ = root_,
  title = 'My Awesome Project',
  description = 'A Vize Docs Site',
  theme = ScaffoldThemeType.Default,
  injectNpmScripts = true,
  addNpmScriptsPrefix = true,
  npmScriptsPrefix = 'docs',
}: ScaffoldOptions) {
  const resolvedRoot = path.resolve(root_)
  const root = path.relative(process.cwd(), resolvedRoot)

  const resolvedSrcDir = path.resolve(srcDir_)
  const srcDir = path.relative(resolvedRoot, resolvedSrcDir)

  const templateDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../../template',
  )

  // Consumers can install the same archive under the VitePress alias.
  const require = createRequire(path.join(resolvedRoot, 'package.json'))
  let packageName = '@tiktools/vize-docs'
  try {
    const alias = require.resolve('vitepress/package.json')
    if (
      fs.realpathSync(alias) ===
      fs.realpathSync(path.resolve(templateDir, '../package.json'))
    ) {
      packageName = 'vitepress'
    }
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'MODULE_NOT_FOUND'))
      throw error
  }

  const data = {
    srcDir: srcDir ? JSON.stringify(srcDir) : undefined, // omit if default
    title: JSON.stringify(title),
    description: JSON.stringify(description),
    packageName,
    defaultTheme:
      theme === ScaffoldThemeType.Default || theme === ScaffoldThemeType.DefaultCustom,
  }

  const pkgPath = path.resolve('package.json')
  const userPkg = fs.existsSync(pkgPath) ? JSON.parse(await readFile(pkgPath)) : {}

  const useMts = userPkg.type !== 'module'

  const eta = new Eta({
    useWith: true,
    autoEscape: false,
    autoTrim: false,
  })

  const renderFile = async (file: string) => {
    const filePath = path.resolve(
      templateDir,
      file.endsWith('.ts') ? file + '.eta' : file,
    )
    let targetPath = path.resolve(resolvedRoot, file)

    if (useMts && file === '.vitepress/config.ts') {
      targetPath = targetPath.replace(/\.ts$/, '.mts')
    }
    if (file.endsWith('.md')) {
      targetPath = path.resolve(resolvedSrcDir, file)
    }

    const content = await readFile(filePath)
    const compiled = eta.renderString(content, data)

    await mkdir(path.dirname(targetPath), { recursive: true })
    await writeFile(targetPath, compiled)
  }

  const filesToScaffold = [
    'index.md',
    'api-examples.md',
    'markdown-examples.md',
    '.vitepress/config.ts',
  ]

  if (theme === ScaffoldThemeType.DefaultCustom) {
    filesToScaffold.push('.vitepress/theme/index.ts', '.vitepress/theme/style.css')
  } else if (theme === ScaffoldThemeType.Custom) {
    filesToScaffold.push(
      '.vitepress/theme/index.ts',
      '.vitepress/theme/style.css',
      '.vitepress/theme/Layout.vue',
    )
  }

  for (const file of filesToScaffold) {
    await renderFile(file)
  }

  const tips = []

  const gitignorePrefix = root ? `${slash(root)}/.vitepress` : '.vitepress'
  if (fs.existsSync('.git')) {
    tips.push(
      `Make sure to add ${c.cyan(`${gitignorePrefix}/dist`)} and ${c.cyan(`${gitignorePrefix}/cache`)} to your ${c.cyan(`.gitignore`)} file.`,
    )
  }

  if (
    theme !== ScaffoldThemeType.Default &&
    !userPkg.dependencies?.['vue'] &&
    !userPkg.devDependencies?.['vue']
  ) {
    tips.push(
      `Since you've chosen to customize the theme, you should also explicitly install ${c.cyan(`vue`)} as a dev dependency.`,
    )
  }

  const tip = tips.length ? c.yellow([`\n\nTips:`, ...tips].join('\n- ')) : ``
  const dir = root ? ' ' + root : ''
  const pm = getPackageManager()

  if (injectNpmScripts) {
    const scripts: Record<string, string> = {}
    const prefix = addNpmScriptsPrefix ? `${npmScriptsPrefix}:` : ''

    scripts[`${prefix}dev`] = `vizedocs dev${dir}`
    scripts[`${prefix}build`] = `vizedocs build${dir}`
    scripts[`${prefix}preview`] = `vizedocs preview${dir}`

    Object.assign(userPkg.scripts || (userPkg.scripts = {}), scripts)
    await writeFile(pkgPath, JSON.stringify(userPkg, null, 2))

    return `Done! Now run ${c.cyan(`${pm} run ${prefix}dev`)} and start writing.${tip}`
  } else {
    return `You're all set! Now run ${c.cyan(`${pm === 'npm' ? 'npx' : pm} vizedocs dev${dir}`)} and start writing.${tip}`
  }
}
