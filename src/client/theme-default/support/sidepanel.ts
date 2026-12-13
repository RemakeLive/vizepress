import type { SidepanelProps } from '@docsearch/sidepanel-js'
import type { DefaultTheme } from '@remakelive/vizepress/theme'

import type { DocSearchAskAi } from '../../../../types/docsearch.js'
// FIXME: remove when https://github.com/algolia/docsearch/pull/2906 is released
export type ResolvedSidePanelProps = SidepanelProps & {
  agentStudio?: boolean
  searchParameters?: DocSearchAskAi['searchParameters']
  suggestedQuestions?: boolean
  useStagingEnv?: boolean
}

/**
 * Builds the DocSearch side panel config from the resolved Ask AI options.
 */
export function buildSidePanelProps(
  askAi: DocSearchAskAi,
  options: DefaultTheme.AlgoliaSearchOptions
): ResolvedSidePanelProps {
  const { sidePanel, ...askAiRest } = JSON.parse(
    JSON.stringify(askAi)
  ) as DocSearchAskAi

  return {
    container: '#vp-docsearch-sidepanel',
    indexName: options.indexName,
    appId: options.appId,
    apiKey: options.apiKey,
    ...askAiRest,
    ...(sidePanel && sidePanel !== true ? sidePanel : {})
  } as ResolvedSidePanelProps
}
