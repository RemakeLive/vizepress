import './styles/vars.css'
import './styles/base.css'
import './styles/icons.css'
import './styles/utils.css'
import './styles/components/custom-block.css'
import './styles/components/vp-code.css'
import './styles/components/vp-code-group.css'
import './styles/components/vp-doc.css'
import './styles/components/vp-sponsor.css'

import type { Theme } from '@remakelive/vizepress'

import { VPBadge } from './components.js'
import Layout from './Layout.vue'

export * from './components.js'
export { useLayout, useLocalNav, useSidebar } from './composables/layout.js'

const theme: Theme = {
  Layout,
  enhanceApp: ({ app }) => {
    app.component('Badge', VPBadge)
  }
}

export default theme
