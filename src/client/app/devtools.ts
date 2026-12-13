import { setupDevToolsPlugin } from '@vue/devtools-api'
import type { App } from 'vue'

import type { VizeDocsData } from './data.js'
import type { Router } from './router.js'

const COMPONENT_STATE_TYPE = 'Vize Docs'

export const setupDevtools = (
  app: App,
  router: Router,
  data: VizeDocsData
): void => {
  setupDevToolsPlugin(
    {
      // fix recursive reference
      app: app as any,
      id: 'org.tiktools.vize-docs',
      label: 'Vize Docs',
      packageName: '@tiktools/vize-docs',
      homepage: 'https://github.com/RemakeLive/vize-docs',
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
