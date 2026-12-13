import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, writeFile, rm, glob } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { typeCheck } from '@vizejs/native'
import { parse } from 'vue/compiler-sfc'

execFileSync('tsc', ['-p', 'tsconfig.json'], { stdio: 'inherit' })
execFileSync('tsc', ['-p', 'tsconfig.tools.json'], { stdio: 'inherit' })
const temp = await mkdtemp(resolve('.vizedocs-check-'))
try {
  let count = 0
  for await (const file of glob(['src/**/*.vue', 'examples/*/components/**/*.vue'])) {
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
    count++
  }
  await writeFile(
    resolve(temp, 'tsconfig.json'),
    JSON.stringify({
      extends: '../tsconfig.json',
      compilerOptions: {
        rootDirs: ['.', '..'],
        noUnusedLocals: false,
        noUnusedParameters: false,
      },
      include: ['./**/*.ts', '../src/client/shims.d.ts'],
    }),
  )
  execFileSync('tsc', ['-p', temp], { stdio: 'inherit' })
  console.log('Checked ' + count + ' Vue components with Vize and TypeScript')
} finally {
  await rm(temp, { recursive: true, force: true })
}
