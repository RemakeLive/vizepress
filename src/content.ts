import type { Article, Part } from './types.js';
import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { parse } from 'yaml';
import { createMarkdownRenderer } from './anchors.ts';

export const route = (file: string) => file.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html');

export async function readSite(root: string, base: string) {
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base)) throw Error('Expected a base such as /guide/');
  const docs = resolve(root, 'docs');
  const files = (await readdir(docs, { recursive: true, withFileTypes: true }))
    .filter((f) => f.isFile() && f.name.endsWith('.md'))
    .map((f) =>
      resolve(f.parentPath, f.name)
        .slice(docs.length + 1)
        .split(sep)
        .join('/'),
    )
    .filter((file) => !file.split('/').some((part) => /^[._]/.test(part)))
    .sort();
  if (!files.includes('index.md')) throw Error('Missing docs/index.md');
  const md = createMarkdownRenderer();
  const pages: Article[] = [];
  const targets: { file: string; path: string; hash: string }[] = [];
  for (const file of files) {
    const source = await readFile(resolve(docs, file), 'utf8');
    const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
    const meta: unknown = header?.[1] ? (parse(header[1]) ?? {}) : {};
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) throw Error('Invalid metadata in ' + file);
    for (const key of ['title', 'lang'] as const) {
      if (key in meta && typeof Reflect.get(meta, key) !== 'string')
        throw Error(file + ': expected text for ' + key);
    }
    if ('search' in meta && typeof meta.search !== 'boolean')
      throw Error(file + ': expected boolean for search');
    const body = source.slice(header?.[0].length ?? 0);
    const tokens = md.parse(body, {});
    const headings: Article['headings'] = [];
    const parts: Part[] = [];
    let start = 0;
    const flush = (end: number) => {
      const html = md.renderer.render(tokens.slice(start, end), md.options, {});
      if (html) parts.push({ html });
    };
    for (const [i, token] of tokens.entries()) {
      if (token.type === 'heading_open')
        headings.push({ id: String(token.attrGet('id')), title: tokens[i + 1]?.content ?? '' });
      if (token.type === 'html_block') {
        const block = /^<([A-Z]\w*)\s*\/>$/.exec(token.content.trim());
        if (block?.[1]) {
          flush(i);
          parts.push({ component: block[1] });
          start = i + 1;
        }
      }
      for (const child of token.children ?? []) {
        const attr = child.type === 'image' ? 'src' : 'href';
        const href = child.attrGet(attr);
        if (typeof href !== 'string' || !href || /^(?:[a-z][\w+.-]*:|\/\/)/i.test(href)) continue;
        const url = new URL(href, 'https://local.invalid/' + route(file));
        const path = route(decodeURIComponent(url.pathname.slice(1)));
        targets.push({ file, path, hash: decodeURIComponent(url.hash.slice(1)) });
        child.attrSet(attr, base + route(url.pathname.slice(1)) + url.search + url.hash);
      }
    }
    flush(tokens.length);
    const title = String(('title' in meta ? meta.title : undefined) ?? headings[0]?.title ?? file);
    const lang = String(('lang' in meta ? meta.lang : undefined) ?? 'en');
    pages.push({
      file,
      title,
      lang,
      parts,
      headings,
      body,
      href: base + route(file),
      search: !('search' in meta && meta.search === false),
    });
  }
  const routes = new Map(
    pages.flatMap((page) =>
      [route(page.file), page.file.replace(/\.md$/, '.html')].map((path) => [path, page]),
    ),
  );
  for (const { file, path, hash } of targets) {
    const page = routes.get(path);
    if (page && (!hash || page.headings.some((h) => h.id === hash))) continue;
    const asset = resolve(root, 'public', path);
    if (
      !page &&
      asset.startsWith(resolve(root, 'public') + sep) &&
      (await stat(asset).catch(() => null))?.isFile()
    )
      continue;
    throw Error(file + ': broken link to ' + path + (hash ? '#' + hash : ''));
  }
  return pages;
}
