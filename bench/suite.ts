import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { writeFileSync } from 'node:fs'

const [directory, checkout] = process.argv.slice(2)
assert.ok(
  directory && checkout,
  'Supply a new scratch directory and a local TikTools checkout',
)
const lab = resolve(directory)
function run(command: string, ...args: string[]) {
  execFileSync(command, args, { stdio: 'inherit' })
}
function stage(name: string, ...args: string[]) {
  run(process.execPath, 'bench/' + name + '.ts', lab, ...args)
}
run('npm', 'run', 'bench:check')
run('npm', 'run', 'test:native')
stage('prepare', resolve(checkout))
const differential = execFileSync(process.execPath, [
  'bench/markdown.ts',
  resolve(lab, 'site/docs/content'),
])
writeFileSync(resolve(lab, 'differential.json'), differential)
process.stdout.write(differential)
stage('environment')
stage('packages')
stage('run', 'isolated')
stage('boundary')
run('bun', 'bench/boundary.ts', lab)
stage('run', 'native')
stage('run', 'combined')
stage('pagefind')
stage('parity')
stage('edit')
stage('search', '7', 'original,control,markdown,index,pagefind,both,fontless')
stage('exports')
stage('report')
