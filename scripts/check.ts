import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { parse } from 'vue/compiler-sfc';
import { glob } from 'node:fs/promises';

execFileSync('tsc', ['-p', 'tsconfig.json'], { stdio: 'inherit' });
const temp = await mkdtemp(resolve('.vizedocs-check-'));
try {
  const files: string[] = [];
  for await (const file of glob(['src/**/*.vue', 'examples/*/components/**/*.vue'])) {
    const { descriptor, errors } = parse(await readFile(file, 'utf8'), { filename: file });
    if (errors.length) throw errors[0];
    const script = descriptor.scriptSetup;
    if (descriptor.script || !script || script.lang !== 'ts')
      throw Error(file + ' requires <script setup lang="ts">');
    const target = resolve(temp, files.length + '.ts');
    const code = script.content.replaceAll(
      "from './",
      "from '" + resolve(dirname(file)).replaceAll('\\', '/') + '/',
    );
    await writeFile(target, "import {defineProps} from 'vue'\n" + code);
    files.push(target);
  }
  // Template references are invisible to tsc in extracted setup blocks.
  await writeFile(
    resolve(temp, 'tsconfig.json'),
    JSON.stringify({
      extends: '../tsconfig.json',
      compilerOptions: { noUnusedLocals: false },
      include: [],
      files,
    }),
  );
  execFileSync('tsc', ['-p', temp], { stdio: 'inherit' });
} finally {
  await rm(temp, { recursive: true, force: true });
}
