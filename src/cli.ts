#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { buildSite, devSite, previewSite } from './index.js';
const {
  values,
  positionals: [command, root, extra],
} = parseArgs({ allowPositionals: true, options: { base: { type: 'string' }, port: { type: 'string' } } });
const options = { root, base: values.base, port: values.port ? Number(values.port) : undefined };
if (extra || !command || !['build', 'dev', 'preview'].includes(command)) {
  console.error('Usage: vizedocs <build|dev|preview> [root] [--base /docs/] [--port 5173]');
  process.exitCode = 1;
} else if (command === 'build') {
  const { dist, pages } = await buildSite(options);
  console.log('Built ' + pages + ' pages in ' + dist);
} else {
  const server = await (command === 'dev' ? devSite : previewSite)(options);
  server.printUrls();
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close());
}
