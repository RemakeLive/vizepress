import { execFileSync } from 'node:child_process';
import { copyFile, chmod } from 'node:fs/promises';
execFileSync('tsc', ['-p', 'tsconfig.build.json'], { stdio: 'inherit' });
await copyFile('src/Site.vue', 'dist/Site.vue');
await chmod('dist/cli.js', 0o755);
