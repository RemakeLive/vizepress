import fs from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { cancel, confirm, group, intro, outro, select, text } from '@clack/prompts'
import { Eta } from 'eta'
import c from 'picocolors'

import { installedPackage, nativeDirectory, projectLayout } from '../configDirectory.js'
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

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

const getPackageManager = () => {
  const name = process.env?.npm_config_user_agent || 'npm'
  return name.split('/')[0]
}

export async function init(root?: string) {
  intro(c.bold(c.cyan('Welcome to VizePress!')))

  type Answers = Required<Omit<ScaffoldOptions, 'useTs'>>
  const options = await group<{ [K in keyof Answers]: Answers[K] | symbol }>(
    {
      root: async () => {
        if (root) return root

        return text({
          message: 'Where should VizePress initialize the config?',
          initialValue: './',
          defaultValue: './',
        })
      },

      srcDir: async ({ results }) => {
        return text({
          message: 'Where should VizePress look for your markdown files?',
          initialValue: results.root ?? './',
          defaultValue: results.root ?? './',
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
          placeholder: 'A VizePress Site',
          defaultValue: 'A VizePress Site',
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
          message: 'Add VizePress npm scripts to package.json?',
        })
      },

      addNpmScriptsPrefix: async ({ results }) => {
        if (!results.injectNpmScripts) return false

        return confirm({
          message: 'Add a prefix for VizePress npm scripts?',
        })
      },

      npmScriptsPrefix: async ({ results }) => {
        if (!results.addNpmScriptsPrefix) return 'docs'

        return text({
          message: 'Prefix for VizePress npm scripts:',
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
  description = 'A VizePress Site',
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

  const packageName = installedPackage(resolvedRoot)
  const { directory, configPath } = projectLayout(resolvedRoot)
  if (configPath) {
    throw Error(
      `Found an existing site at ${configPath}. Use vizepress dev or build directly.`,
    )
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
  const userPkg: unknown = fs.existsSync(pkgPath)
    ? JSON.parse(await readFile(pkgPath))
    : {}
  if (!isObject(userPkg)) throw Error('Expected an object in package.json.')
  const hasVue = [userPkg.dependencies, userPkg.devDependencies].some(
    (entries) => isObject(entries) && Object.hasOwn(entries, 'vue'),
  )
  const dir = root ? ' ' + slash(root) : ''
  const prefix = addNpmScriptsPrefix ? `${npmScriptsPrefix}:` : ''
  if (injectNpmScripts) {
    const scripts = userPkg.scripts ?? {}
    if (!isObject(scripts)) throw Error('Expected a scripts object in package.json.')
    for (const command of ['dev', 'build', 'preview']) {
      const name = prefix + command
      const line = `vizepress ${command}${dir}`
      if (Object.hasOwn(scripts, name) && scripts[name] !== line)
        throw Error(
          `The ${name} script already exists. Choose another prefix or skip adding scripts.`,
        )
      scripts[name] = line
    }
    userPkg.scripts = scripts
  }

  const useMts = userPkg.type !== 'module'

  const eta = new Eta({
    useWith: true,
    autoEscape: false,
    autoTrim: false,
  })

  const files = ['index.md', 'api-examples.md', 'markdown-examples.md', 'config.ts']
  if (theme !== ScaffoldThemeType.Default) {
    files.push('theme/index.ts', 'theme/style.css')
    if (theme === ScaffoldThemeType.Custom) files.push('theme/Layout.vue')
  }
  const targets = files.map((file) => {
    const page = file.endsWith('.md')
    const source = page ? file : nativeDirectory + '/' + file
    const filename = useMts && file === 'config.ts' ? 'config.mts' : file
    return {
      template: path.resolve(
        templateDir,
        source.endsWith('.ts') ? source + '.eta' : source,
      ),
      target: page
        ? path.resolve(resolvedSrcDir, filename)
        : path.resolve(resolvedRoot, directory, filename),
    }
  })

  // Never replace a guide when a user tries init on an existing project.
  for (const { target } of targets) {
    if (fs.existsSync(target))
      throw Error(`Cannot initialize over existing file ${target}.`)
  }
  for (const { template, target } of targets) {
    const compiled = eta.renderString(await readFile(template), data)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, compiled, { flag: 'wx' })
  }

  const tips = []

  const gitignorePrefix = root ? `${slash(root)}/${directory}` : directory
  if (fs.existsSync('.git')) {
    tips.push(
      `Make sure to add ${c.cyan(`${gitignorePrefix}/dist`)} and ${c.cyan(`${gitignorePrefix}/cache`)} to your ${c.cyan(`.gitignore`)} file.`,
    )
  }

  if (theme !== ScaffoldThemeType.Default && !hasVue) {
    tips.push(
      `Since you've chosen to customize the theme, you should also explicitly install ${c.cyan(`vue`)} as a dev dependency.`,
    )
  }

  const tip = tips.length ? c.yellow([`\n\nTips:`, ...tips].join('\n- ')) : ``
  const pm = getPackageManager()

  if (injectNpmScripts) {
    await writeFile(pkgPath, JSON.stringify(userPkg, null, 2))

    return `Done! Now run ${c.cyan(`${pm} run ${prefix}dev`)} and start writing.${tip}`
  } else {
    return `You're all set! Now run ${c.cyan(`${pm === 'npm' ? 'npx' : pm} vizepress dev${dir}`)} and start writing.${tip}`
  }
}
