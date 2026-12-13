export interface Options {
  root?: string | undefined;
  base?: string | undefined;
  port?: number | undefined;
}
export interface Link {
  title: string;
  href: string;
}
export interface RecordEntry extends Link {
  lang: string;
  text: string;
}
export type Part = { html: string; component?: never } | { component: string; html?: never };
export interface Page extends Link {
  lang: string;
  parts: Part[];
}
export interface Article extends Page {
  file: string;
  headings: { id: string; title: string }[];
  body: string;
  search: boolean;
}
export interface Data {
  links: Link[];
  base: string;
  page: Page;
}
export type Render = (data: Data) => Promise<string>;
