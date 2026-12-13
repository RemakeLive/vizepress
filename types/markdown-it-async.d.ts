// The 2.2 release combines default and named bindings in one type-only
// import (TS1363). Describe the operations used by the renderer here so
// consumers can check our declarations without patching their installation.
import type MarkdownIt from 'markdown-it'
import type { Options } from 'markdown-it'

export interface MarkdownItAsyncOptions extends Omit<Options, 'highlight'> {
  highlight?:
    | ((code: string, lang: string, attrs: string) => string | Promise<string>)
    | null
    | undefined
  warnOnSyncRender?: boolean
}

export interface MarkdownItAsync extends MarkdownIt {
  renderAsync(source: string, env?: unknown): Promise<string>
  use<Args extends unknown[]>(
    plugin: (md: this, ...args: Args) => void,
    ...args: Args
  ): this
}

export declare const MarkdownItAsync: {
  new (options?: MarkdownItAsyncOptions): MarkdownItAsync
}
export declare function replaceAsync(
  source: string,
  pattern: RegExp,
  replace: (...match: string[]) => Promise<string>,
): Promise<string>
