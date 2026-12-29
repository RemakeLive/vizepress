import DefaultTheme from '@remakelive/vizepress/theme'
import type { Theme } from '@remakelive/vizepress'

import LandingHome from './components/LandingHome.vue'
import LandingProposal from './components/proposal/LandingProposal.vue'
import Layout from './Layout.vue'
import './style.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('home', LandingHome)
    app.component('LandingProposal', LandingProposal)
  },
} satisfies Theme
