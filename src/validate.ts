import type { Data, Link, RecordEntry, Part } from './types.js';

function link(input: unknown): input is Link {
  return (
    typeof input === 'object' &&
    input !== null &&
    'title' in input &&
    typeof input.title === 'string' &&
    'href' in input &&
    typeof input.href === 'string'
  );
}
function part(input: unknown): input is Part {
  return (
    typeof input === 'object' &&
    input !== null &&
    (('html' in input && typeof input.html === 'string' && !('component' in input)) ||
      ('component' in input && typeof input.component === 'string' && !('html' in input)))
  );
}
export function pageData(data: unknown): Data {
  if (
    typeof data === 'object' &&
    data !== null &&
    'page' in data &&
    link(data.page) &&
    'lang' in data.page &&
    typeof data.page.lang === 'string' &&
    'parts' in data.page &&
    Array.isArray(data.page.parts) &&
    data.page.parts.every(part) &&
    'links' in data &&
    Array.isArray(data.links) &&
    data.links.every(link) &&
    'base' in data &&
    typeof data.base === 'string'
  ) {
    return {
      base: data.base,
      links: data.links,
      page: { ...data.page, lang: data.page.lang, parts: data.page.parts },
    };
  }
  throw Error('Invalid page data');
}
export function searchData(data: unknown): RecordEntry[] {
  if (
    Array.isArray(data) &&
    data.every(
      (value: unknown): value is RecordEntry =>
        link(value) &&
        'text' in value &&
        typeof value.text === 'string' &&
        'lang' in value &&
        typeof value.lang === 'string',
    )
  )
    return data;
  throw Error('Invalid search data');
}
