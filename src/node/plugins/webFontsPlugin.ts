import type { Plugin } from 'vite'

const webfontMarkerRE =
  /\/(?:\*|\/) *webfont-marker-begin *(?:\*\/|\n|\r|\n\r|\r\n)([^]*?)\/(?:\*|\/) *webfont-marker-end *(?:\*\/|\n|\r|\n\r|\r\n|$)/g

export const webFontsPlugin = (enabled = false): Plugin => ({
  name: 'vitepress:webfonts',
  enforce: 'pre',

  transform: {
    filter: { id: /[\\/]fonts\.s?css/ },
    handler(code) {
      if (enabled) {
        // keep every marked block, joined in source order
        const blocks = [...code.matchAll(webfontMarkerRE)].map((match) => match[1])
        return blocks.length ? blocks.join('') : undefined
      } else {
        return code.replace(webfontMarkerRE, '')
      }
    }
  }
})
