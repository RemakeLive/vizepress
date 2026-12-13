import type { SiteProps } from './view.js';
import type { Data } from './types.js';
import type { Component } from 'vue';
import { createSSRApp, createApp } from 'vue';
import Site from './Site.vue';
const modules = import.meta.glob<Component>('../components/*.vue', { eager: true, import: 'default' });
const components = Object.fromEntries(
  Object.entries(modules).map(([key, value]) => [key.slice(key.lastIndexOf('/') + 1, -4), value]),
);
export function app(data: Data, hydrate = true) {
  for (const part of data.page.parts) {
    if (part.component && !Object.hasOwn(components, part.component))
      throw Error('Missing components/' + part.component + '.vue');
  }
  return (hydrate ? createSSRApp : createApp)(Site, { ...data, components } satisfies SiteProps);
}
