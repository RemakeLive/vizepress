import { setupDevToolsPlugin } from '@vue/devtools-api'
import type { App } from 'vue'

import type { VizePressData } from './data.js'
import type { Router } from './router.js'

const COMPONENT_STATE_TYPE = 'VizePress'

export const setupDevtools = (
  app: App,
  router: Router,
  data: VizePressData
): void => {
  setupDevToolsPlugin(
    {
      // fix recursive reference
      app: app as any,
      id: 'org.remakelive.vizepress',
      label: 'VizePress',
      packageName: '@remakelive/vizepress',
      homepage: 'https://github.com/RemakeLive/vizepress',
      componentStateTypes: [COMPONENT_STATE_TYPE]
    },
    (api) => {
      api.on.inspectComponent((payload) => {
        payload.instanceData.state.push({
          type: COMPONENT_STATE_TYPE,
          key: 'route',
          value: router.route,
          editable: false
        })

        payload.instanceData.state.push({
          type: COMPONENT_STATE_TYPE,
          key: 'data',
          value: data,
          editable: false
        })
      })
    }
  )
}
