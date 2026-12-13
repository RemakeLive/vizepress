import type { Options, Data, Article, Render } from './types.js';
import type { InlineConfig, Manifest } from 'vite';
export type { Options } from './types.js';
import { build, createServer, preview as serve } from 'vite';
import { vize } from '@vizejs/vite-plugin';
import { resolve, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdtemp, copyFile, readFile, writeFile, mkdir, rm, rename } from 'node:fs/promises';
import { readSite } from './content.js';

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
async function write(dir: string, path: string, value: string) {
  const file = resolve(dir, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, value);
}

async function project({ root = process.cwd(), base = '/' }: Options = {}) {
  root = resolve(root);
  const pages = await readSite(root, base);
  const temp = await mkdtemp(resolve(root, '.vizedocs-'));
  const clean = () => rm(temp, { force: true, recursive: true });
  try {
    for (const name of ['Site.vue', 'view.js', 'validate.js', 'types.js', 'app.js', 'client.js', 'server.js'])
      await copyFile(resolve(import.meta.dirname, name), resolve(temp, name));
  } catch (error) {
    await clean();
    throw error;
  }
  const config = (ssr = false): InlineConfig => ({
    root,
    base,
    configFile: false,
    appType: 'mpa',
    resolve: { dedupe: ['vue'] },
    plugins: [vize({ ssr, scanPatterns: [basename(temp) + '/Site.vue', 'components/*.vue'] })],
  });
  return { root, base, pages, temp, config, clean };
}

function records(pages: Article[]) {
  return pages
    .filter((p) => p.search)
    .map(({ title, lang, href, body }) => ({ title, lang, href, text: title + ' ' + body }));
}

async function html(pages: Article[], current: Article, base: string, assets: string, render?: Render) {
  const { parts, lang, href, title } = current;
  const links = pages.filter((p) => p.lang === lang).map(({ title, href }) => ({ title, href }));
  const data: Data = { links, base, page: { parts, lang, href, title } };
  const content = render ? await render(data) : '';
  return `<!doctype html><html lang="${escape(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title>${assets}</head><body><div id="app">${content}</div><script type="application/json" id="data">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script></body></html>`;
}

export async function buildSite(options: Options = {}) {
  const { temp, root, base, pages, config, clean } = await project(options);
  const output = resolve(temp, 'site');
  const dist = resolve(root, 'dist/vizedocs');
  try {
    await build({
      ...config(true),
      build: {
        ssr: resolve(temp, 'server.js'),
        outDir: resolve(temp, 'ssr'),
        copyPublicDir: false,
        rolldownOptions: { output: { entryFileNames: 'server.mjs' } },
      },
    });
    const { render }: { render: Render } = await import(pathToFileURL(resolve(temp, 'ssr/server.mjs')).href);
    await build({
      ...config(),
      build: {
        manifest: true,
        outDir: output,
        rolldownOptions: { input: resolve(temp, 'client.js') },
      },
    });
    const manifest: Manifest = JSON.parse(await readFile(resolve(output, '.vite/manifest.json'), 'utf8'));
    const entry = Object.values(manifest).find((item) => item.isEntry);
    if (!entry) throw Error('Missing browser entry');
    const assets =
      (entry.css ?? []).map((file) => `<link rel="stylesheet" href="${base}${file}">`).join('') +
      `<script type="module" src="${base}${entry.file}"></script>`;
    const index = ['# Documentation'];
    for (const page of pages) {
      await write(output, page.file.replace(/\.md$/, '.html'), await html(pages, page, base, assets, render));
      if (page.search) {
        await write(output, 'markdown/' + page.file, page.body);
        index.push(`- [${page.title}](${base}markdown/${page.file})`);
      }
    }
    await write(output, 'search.json', JSON.stringify(records(pages)));
    await write(output, 'llms.md', index.join('\n\n') + '\n');
    await mkdir(dirname(dist), { recursive: true });
    await rm(dist, { recursive: true, force: true });
    await rename(output, dist);
    return { dist, pages: pages.length };
  } finally {
    await clean();
  }
}

export async function previewSite({ root = process.cwd(), base = '/', port }: Options = {}) {
  return serve({
    root,
    base,
    configFile: false,
    appType: 'mpa',
    build: { outDir: 'dist/vizedocs' },
    preview: { host: '127.0.0.1', ...(port !== undefined ? { port } : {}) },
  });
}

export async function devSite(options: Options = {}) {
  const { root, base, config, temp, clean } = await project(options);
  const settings = config();
  settings.plugins?.push({
    name: 'vizedocs',
    configureServer(server) {
      server.watcher.on('all', (_, file) => {
        if (file.endsWith('.md')) server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use(async (req, res, next) => {
        try {
          const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
          if (
            !path.startsWith(base) ||
            !(path.endsWith('/') || path.endsWith('.html') || path === base + 'search.json')
          )
            return next();
          const pages = await readSite(root, base);
          if (path === base + 'search.json') {
            res.setHeader('Content-Type', 'application/json');
            return res.end(JSON.stringify(records(pages)));
          }
          const current = pages.find(
            (p) => p.href === path || base + p.file.replace(/\.md$/, '.html') === path,
          );
          if (!current) return next();
          const assets = `<script type="module" src="/${basename(temp)}/client.js"></script>`;
          const result = await server.transformIndexHtml(path, await html(pages, current, base, assets));
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(result);
        } catch (error) {
          next(error);
        }
      });
    },
  });
  try {
    const server = await createServer({
      ...settings,
      server: { host: '127.0.0.1', ...(options.port !== undefined ? { port: options.port } : {}) },
    });
    server.httpServer?.once('close', clean);
    await server.listen();
    return server;
  } catch (error) {
    await clean();
    throw error;
  }
}
