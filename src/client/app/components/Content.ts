import { useData, useRoute } from '@remakelive/vizepress'
import { defineComponent, h, watch } from 'vue'

import { contentUpdatedCallbacks } from '../utils.js'

const runCbs = () => contentUpdatedCallbacks.forEach((fn) => fn())

export const Content = defineComponent({
  name: 'VizePressContent',
  props: {
    as: { type: [Object, String], default: 'div' }
  },
  setup(props) {
    const { frontmatter, site } = useData()
    const route = useRoute()
    watch(frontmatter, runCbs, { deep: true, flush: 'post' })
    return () =>
      h(
        props.as,
        site.value.contentProps ?? { style: { position: 'relative' } },
        [
          route.component
            ? h(route.component, {
                onVnodeMounted: runCbs,
                onVnodeUpdated: runCbs,
                onVnodeUnmounted: runCbs
              })
            : '404 Page Not Found'
        ]
      )
  }
})
