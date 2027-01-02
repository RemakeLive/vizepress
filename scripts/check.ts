import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, writeFile, rm, glob } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { typeCheck } from '@vizejs/native'
import { parse } from 'vue/compiler-sfc'

for (const config of [
  'tsconfig.json',
  'tsconfig.tools.json',
  '__tests__/tsconfig.json',
  'bench/tsconfig.json',
]) {
  execFileSync('tsc', ['-p', config], { stdio: 'inherit' })
}

const temp = await mkdtemp(resolve('.vizepress-check-'))
try {
  const components: string[] = []
  for await (const file of glob([
    'src/**/*.vue',
    'examples/*/components/**/*.vue',
    'examples/showcase/.vizepress/theme/**/*.vue',
    '__tests__/e2e/**/*.vue',
    '__tests__/e2e/.vitepress/theme/components/*.vue',
  ])) {
    const source = await readFile(file, 'utf8')
    const { descriptor, errors } = parse(source, { filename: file })
    if (errors.length) throw errors[0]
    for (const script of [descriptor.script, descriptor.scriptSetup]) {
      if (script && script.lang !== 'ts') throw Error(file + ' requires lang="ts"')
    }
    const result = typeCheck(source, {
      filename: file,
      strict: true,
      includeVirtualTs: true,
      checkTemplateBindings: true,
      checkProps: true,
      checkEmits: true,
    })
    if (result.errorCount || !result.virtualTs)
      throw Error(file + ': ' + result.diagnostics.map((d) => d.message).join('\n'))
    const target = resolve(temp, file + '.ts')
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, result.virtualTs)
    components.push('./' + file + '.ts')
  }
  await writeFile(
    resolve(temp, 'tsconfig.json'),
    JSON.stringify({
      extends: '../__tests__/tsconfig.json',
      compilerOptions: {
        rootDirs: ['.', '..'],
        noUnusedLocals: false,
        noUnusedParameters: false,
      },
      files: [...components, '../src/client/shims.d.ts'],
      include: [],
    }),
  )
  execFileSync('tsc', ['-p', temp], { stdio: 'inherit' })
  console.log('Checked ' + components.length + ' Vue components with Vize and TypeScript')
} finally {
  await rm(temp, { recursive: true, force: true })
}
