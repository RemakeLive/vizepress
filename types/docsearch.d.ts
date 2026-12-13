// Public configuration must be importable without the optional browser SDKs.
// The runtime adapter checks its final options against DocSearch itself.
type Facet = string | Facet[]
type Labels = { [key: string]: string | Labels }
type ButtonLabels = { buttonText?: string; buttonAriaLabel?: string }
type Credentials = { appId?: string; apiKey?: string; indexName?: string }

interface SearchParameters {
  facetFilters?: Facet
  filters?: string
  attributesToRetrieve?: string[]
  restrictSearchableAttributes?: string[]
  distinct?: boolean | number | string
  hitsPerPage?: number
  [parameter: string]: unknown
}

export interface DocSearchProps extends Credentials {
  placeholder?: string
  maxResultsPerGroup?: number
  disableUserPersonalization?: boolean
  initialQuery?: string
  translations?: { button?: ButtonLabels; modal?: Labels }
  recentSearchesLimit?: number
  recentSearchesWithFavoritesLimit?: number
  searchParameters?: SearchParameters
  insights?: boolean
  askAi?: DocSearchAskAi | string
  /** Infer the mode from the available credentials by default. */
  mode?: 'auto' | 'sidePanel' | 'hybrid' | 'modal'
}

export interface DocSearchAskAi extends Credentials {
  assistantId?: string
  agentStudio?: boolean
  suggestedQuestions?: boolean
  useStagingEnv?: boolean
  searchParameters?: SearchParameters
  sidePanel?: boolean | SidepanelProps
}

type Shortcuts = { 'Ctrl/Cmd+I'?: boolean }
export interface SidepanelProps {
  keyboardShortcuts?: Shortcuts
  button?: {
    variant?: 'floating' | 'inline'
    translations?: ButtonLabels
    keyboardShortcuts?: Shortcuts
  }
  panel?: {
    variant?: 'floating' | 'inline'
    side?: 'left' | 'right'
    pushSelector?: string
    width?: string | number
    expandedWidth?: string | number
    suggestedQuestions?: boolean
    translations?: Labels
    keyboardShortcuts?: Shortcuts
    useStagingEnv?: boolean
  }
}
