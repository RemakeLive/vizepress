<script lang="ts" setup>
import localSearchIndex from '@localSearchIndex'
import {
  computedAsync,
  watchDebounced,
  onKeyStroke,
  useEventListener,
  useLocalStorage,
  useSessionStorage
} from '@vueuse/core'
import type { SearchResult } from 'minisearch'
import type { LocalHit } from '../support/native-search'
import { useRouter, withBase } from '@remakelive/vizepress'
import {
  computed,
  markRaw,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
  watchEffect,
  type Ref
} from 'vue'

import type { LocalSearchTranslations } from '../../../../types/local-search'
import VPSearchText from './VPSearchText.vue'
import { loadPreviews } from '../support/preview-loader'
import { highlightText } from '../support/search-preview'
import { useData } from '../composables/data'
import { useBodyScrollLock } from '../composables/scroll-lock'
import { loadLocalSearchIndex } from '../support/local-search'
import { createSearchTranslate } from '../support/translation'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const el = useTemplateRef<HTMLDialogElement>('el')

/* Search */

const searchIndexData = shallowRef(localSearchIndex)

// hmr
if (import.meta.hot) {
  // Closing the dialog unmounts this component. Keep one subscription
  // per module and hand the latest locale loader to the next instance.
  const state = import.meta.hot.data as { active?: typeof searchIndexData }
  if (state.active) {
    searchIndexData.value = state.active.value
  } else {
    import.meta.hot.accept('@localSearchIndex', (m) => {
      if (m && state.active) state.active.value = m.default
    })
  }
  state.active = searchIndexData
}

interface Result extends LocalHit {
  match?: Record<string, unknown>
  terms?: string[]
}

const { localeIndex, theme } = useData()
const isSearchIndexLoading = ref(false)
const isSearching = ref(false)
const showSearchSpinner = computed(() => {
  return isSearchIndexLoading.value || isSearching.value
})

const searchIndex = computedAsync(
  async () => {
    const json = (await searchIndexData.value[localeIndex.value]?.())?.default
    if (!json) return null
    const start = performance.getEntriesByName('vizedocs:benchmark').length
      ? performance.now()
      : undefined
    const index = typeof json === 'function'
      ? await json()
      : loadLocalSearchIndex<Result>(
          json,
          theme.value.search?.provider === 'local'
            ? theme.value.search.options?.miniSearch
            : undefined
        )
    if (start !== undefined) performance.measure('vizedocs:index-init', { start })
    return markRaw(index)
  },
  undefined,
  isSearchIndexLoading
)

const disableQueryPersistence = computed(() => {
  return (
    theme.value.search?.provider === 'local' &&
    theme.value.search.options?.disableQueryPersistence === true
  )
})

const filterText = disableQueryPersistence.value
  ? ref('')
  : useSessionStorage('vitepress:local-search-filter', '')

const showDetailedList = useLocalStorage(
  'vitepress:local-search-detailed-list',
  theme.value.search?.provider === 'local' &&
    theme.value.search.options?.detailedView === true
)

const disableDetailedView = computed(() => {
  return (
    theme.value.search?.provider === 'local' &&
    (theme.value.search.options?.disableDetailedView === true ||
      theme.value.search.options?.detailedView === false)
  )
})

watchEffect(() => {
  if (disableDetailedView.value) {
    showDetailedList.value = false
  }
})

const results: Ref<Result[]> = shallowRef([])

const enableNoResults = ref(false)

watch(filterText, () => {
  enableNoResults.value = false
})

watchDebounced(
  () => [searchIndex.value, filterText.value, showDetailedList.value] as const,
  async ([index, filterTextValue, showDetailedListValue], _old, onCleanup) => {
    let canceled = false
    onCleanup(() => {
      canceled = true
      isSearching.value = false
    })

    if (!index) {
      results.value = []
      return
    }

    isSearching.value = true

    // Search
    if ('query' in index) {
      const found = await index.query(filterTextValue)
      if (canceled) return
      results.value = found
      enableNoResults.value = true
      isSearching.value = false
      return
    }
    const hits = index
      .search(filterTextValue)
      .slice(0, 16)
      .filter((result): result is SearchResult & Result =>
        typeof result.id === 'string' &&
        typeof result.title === 'string' &&
        Array.isArray(result.titles)
      )
    const rows = hits.map(hit => ({
      ...hit,
      terms: [filterTextValue.trim(), ...Object.keys(hit.match)]
    }))
    results.value = rows
    enableNoResults.value = true
    isSearching.value = false
    if (!showDetailedListValue || !rows.length || disableDetailedView.value) return
    const loader = searchIndexData.value[localeIndex.value]?.preview
    if (!loader) return
    try {
      const source = await loader()
      if (canceled || filterText.value !== filterTextValue) return
      const texts = await loadPreviews(source, rows.map(hit => hit.id))
      if (canceled || filterText.value !== filterTextValue || results.value !== rows) return
      results.value = rows.map(hit => ({
        ...hit,
        fragments: highlightText(texts[hit.id] ?? '', hit.terms, 180)
      }))
    } catch (error) {
      // A missing optional preview must never prevent navigation.
      if (!canceled) console.warn('Search previews unavailable', error)
    }
  },
  { debounce: 200, immediate: true }
)

/* Search input focus */

const searchInput = useTemplateRef('searchInput')
const disableReset = computed(() => {
  return filterText.value?.length <= 0
})
function focusSearchInput(select = true) {
  searchInput.value?.focus()
  select && searchInput.value?.select()
}

let opener: HTMLElement | null = null
onMounted(() => {
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  el.value?.showModal()
  focusSearchInput()
})

function onSearchBarClick(event: PointerEvent) {
  if (event.pointerType === 'mouse') {
    focusSearchInput()
  }
}

/* Search keyboard selection */

const selectedIndex = ref(-1)
const disableMouseOver = ref(true)

watch(results, (r, previous) => {
  if (previous.length === r.length && r.every((row, i) => row.id === previous[i]?.id)) return
  selectedIndex.value = r.length ? 0 : -1
  scrollToSelectedResult()
})

function scrollToSelectedResult() {
  nextTick(() => {
    const selectedEl = document.querySelector('.result.selected')
    selectedEl?.scrollIntoView({ block: 'nearest' })
  })
}

function selectPreviousResult(event: KeyboardEvent) {
  event.preventDefault()
  selectedIndex.value--
  if (selectedIndex.value < 0) {
    selectedIndex.value = results.value.length - 1
  }
  disableMouseOver.value = true
  scrollToSelectedResult()
}

function selectNextResult(event: KeyboardEvent) {
  event.preventDefault()
  selectedIndex.value++
  if (selectedIndex.value >= results.value.length) {
    selectedIndex.value = 0
  }
  disableMouseOver.value = true
  scrollToSelectedResult()
}

function isCompositionKey(event: KeyboardEvent) {
  // Some browsers report the final IME keydown as non-composing.
  return event.isComposing || event.keyCode === 229
}

const router = useRouter()

function onSearchInputKeydown(event: KeyboardEvent) {
  if (isCompositionKey(event) || event.defaultPrevented || !results.value.length) return

  const key = event.key
  const unmodified = !event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey
  const macCtrl =
    event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey &&
    document.documentElement.classList.contains('mac')

  if ((unmodified && key === 'ArrowUp') || (macCtrl && key.toLowerCase() === 'p')) {
    selectPreviousResult(event)
  } else if ((unmodified && key === 'ArrowDown') || (macCtrl && key.toLowerCase() === 'n')) {
    selectNextResult(event)
  } else if (unmodified && key === 'Enter') {
    const selectedResult = results.value[selectedIndex.value]
    if (!selectedResult) return
    event.preventDefault()
    router.go(withBase(selectedResult.id))
    emit('close')
  }
}

// Handle Escape before a search input can consume it to clear its value.
// Native cancel remains available for platform-specific dismissal.
onKeyStroke('Escape', event => {
  if (isCompositionKey(event)) return
  event.preventDefault()
  emit('close')
})

/* Translations */

const defaultTranslations: LocalSearchTranslations = {
  button: {
    buttonText: 'Search'
  },
  modal: {
    displayDetails: 'Display detailed list',
    resetButtonTitle: 'Reset search',
    backButtonTitle: 'Close search',
    noResultsText: 'No results for',
    footer: {
      selectText: 'to select',
      selectKeyAriaLabel: 'enter',
      navigateText: 'to navigate',
      navigateUpKeyAriaLabel: 'up arrow',
      navigateDownKeyAriaLabel: 'down arrow',
      closeText: 'to close',
      closeKeyAriaLabel: 'escape'
    }
  }
}

const translate = createSearchTranslate(defaultTranslations)

/* Back */

onMounted(() => {
  // Prevents going to previous site
  window.history.pushState(null, '', null)
})

useEventListener('popstate', (event) => {
  event.preventDefault()
  emit('close')
})

/** Lock body */

const isLocked = useBodyScrollLock()

onMounted(() => {
  isLocked.value = true
})

onBeforeUnmount(() => {
  el.value?.close()
  isLocked.value = false
  if (opener?.isConnected) opener.focus({ preventScroll: true })
})

function resetSearch() {
  filterText.value = ''
  nextTick().then(() => focusSearchInput(false))
}

function onMouseMove(e: MouseEvent) {
  if (!disableMouseOver.value) return
  const el = (e.target as HTMLElement)?.closest<HTMLAnchorElement>('.result')
  const index = Number.parseInt(el?.dataset.index!)
  if (index >= 0 && index !== selectedIndex.value) {
    selectedIndex.value = index
  }
  disableMouseOver.value = false
}
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="el"
      @cancel.prevent="$emit('close')"
      aria-modal="true"
      aria-labelledby="localsearch-label"
      class="VPLocalSearchBox"
    >
      <div class="backdrop" @click="$emit('close')" />

      <div class="shell">
        <form
          class="search-bar"
          @pointerup="onSearchBarClick($event)"
          @submit.prevent=""
        >
          <label
            :title="translate('button.buttonText')"
            id="localsearch-label"
            for="localsearch-input"
          >
            <span aria-hidden="true" class="vpi-search search-icon local-search-icon" />
            <span class="visually-hidden">{{ translate('button.buttonText') }}</span>
          </label>
          <div class="search-actions before">
            <button
              type="button"
              class="back-button"
              :title="translate('modal.backButtonTitle')"
              @click="$emit('close')"
            >
              <span class="vpi-arrow-left local-search-icon" />
            </button>
          </div>
          <input
            ref="searchInput"
            v-model="filterText"
            @keydown="onSearchInputKeydown"
            role="combobox"
            :aria-expanded="results.length > 0"
            :aria-activedescendant="results[selectedIndex] ? 'localsearch-item-' + selectedIndex : undefined"
            aria-autocomplete="list"
            :aria-controls="results?.length ? 'localsearch-list' : undefined"
            aria-labelledby="localsearch-label"
            autocapitalize="off"
            autocomplete="off"
            autocorrect="off"
            class="search-input"
            id="localsearch-input"
            enterkeyhint="go"
            maxlength="64"
            :placeholder="translate('button.buttonText')"
            spellcheck="false"
            type="search"
          />
          <div class="search-actions">
            <span
              class="search-loading"
              :class="{ active: showSearchSpinner }"
              :role="showSearchSpinner ? 'status' : undefined"
              aria-live="polite"
              :aria-label="showSearchSpinner ? 'Loading search results' : undefined"
            />

            <button
              v-if="!disableDetailedView"
              class="toggle-layout-button"
              type="button"
              :aria-pressed="showDetailedList"
              :class="{ 'detailed-list': showDetailedList }"
              :title="translate('modal.displayDetails')"
              @click="
                selectedIndex > -1 && (showDetailedList = !showDetailedList)
              "
            >
              <span class="vpi-layout-list local-search-icon" />
            </button>

            <button
              class="clear-button"
              type="reset"
              :disabled="disableReset"
              :title="translate('modal.resetButtonTitle')"
              @click="resetSearch"
            >
              <span class="vpi-delete local-search-icon" />
            </button>
          </div>
        </form>

        <ul
          :id="results?.length ? 'localsearch-list' : undefined"
          :role="results?.length ? 'listbox' : undefined"
          :aria-busy="showSearchSpinner ? 'true' : 'false'"
          :aria-labelledby="results?.length ? 'localsearch-label' : undefined"
          class="results"
          @mousemove="onMouseMove"
        >
          <li
            v-for="(p, index) in results"
            :key="p.id"
            role="presentation"
          >
            <a
              :id="'localsearch-item-' + index"
              :aria-selected="selectedIndex === index ? 'true' : 'false'"
              role="option"
              tabindex="-1"
              :href="withBase(p.id)"
              class="result"
              :class="{
                selected: selectedIndex === index
              }"
              :aria-label="[...p.titles, p.title].join(' > ')"
              @mouseenter="!disableMouseOver && (selectedIndex = index)"
              @focusin="selectedIndex = index"
              @click="$emit('close')"
              :data-index="index"
            >
              <div>
                <div class="titles">
                  <span class="title-icon">#</span>
                  <span
                    v-for="(t, index) in p.titles"
                    :key="index"
                    class="title"
                  >
                    <VPSearchText :text="t" :terms="p.terms ?? []" />
                    <span class="vpi-chevron-right local-search-icon" />
                  </span>
                  <span class="title main">
                    <VPSearchText :text="p.title" :terms="p.terms ?? []" />
                  </span>
                </div>

                <div v-if="showDetailedList && p.fragments?.length" class="excerpt-wrapper">
                  <div v-if="p.fragments" class="excerpt" inert>
                    <template v-for="(part, i) in p.fragments" :key="i">
                      <mark v-if="part.marked">{{ part.value }}</mark>
                      <template v-else>{{ part.value }}</template>
                    </template>
                  </div>
                </div>
              </div>
            </a>
          </li>
          <li
            v-if="filterText && !results.length && enableNoResults"
            class="no-results"
          >
            {{ translate('modal.noResultsText') }} "<strong>{{ filterText }}</strong>"
          </li>
        </ul>

        <div class="search-keyboard-shortcuts">
          <span>
            <kbd>
              <span class="visually-hidden">{{ translate('modal.footer.navigateUpKeyAriaLabel') }}</span>
              <span aria-hidden="true" class="vpi-arrow-up navigate-icon" />
            </kbd>
            <kbd>
              <span class="visually-hidden">{{ translate('modal.footer.navigateDownKeyAriaLabel') }}</span>
              <span aria-hidden="true" class="vpi-arrow-down navigate-icon" />
            </kbd>
            {{ translate('modal.footer.navigateText') }}
          </span>
          <span>
            <kbd>
              <span class="visually-hidden">{{ translate('modal.footer.selectKeyAriaLabel') }}</span>
              <span aria-hidden="true" class="vpi-corner-down-left navigate-icon" />
            </kbd>
            {{ translate('modal.footer.selectText') }}
          </span>
          <span>
            <kbd><span aria-hidden="true">esc</span><span class="visually-hidden">{{ translate('modal.footer.closeKeyAriaLabel') }}</span></kbd>
            {{ translate('modal.footer.closeText') }}
          </span>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.VPLocalSearchBox::backdrop {
  background: transparent;
}

.VPLocalSearchBox[open] {
  border: 0;
  padding: 0;
  margin: 0;
  background: transparent;
  color: inherit;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
}

.backdrop {
  position: absolute;
  inset: 0;
  background: var(--vp-backdrop-bg-color);
  transition: opacity 0.5s;
}

.shell {
  position: relative;
  padding: 0.75rem;
  margin: 4rem auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  background: var(--vp-local-search-bg);
  width: min(100vw - 3.75rem, 56.25rem);
  height: min-content;
  max-height: min(100vh - 8rem, 56.25rem);
  border-radius: 0.375rem;
}

@media not all and (min-width: 48rem) {
  .shell {
    margin: 0;
    width: 100vw;
    height: 100vh;
    max-height: none;
    border-radius: 0;
  }
}

.search-bar {
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.25rem;
  display: flex;
  align-items: center;
  padding: 0 0.75rem;
  cursor: text;
}

@media not all and (min-width: 48rem) {
  .search-bar {
    padding: 0 0.5rem;
  }
}

.search-bar:focus-within {
  border-color: var(--vp-c-brand-1);
}

.local-search-icon {
  display: block;
  font-size: 1.125rem;
}

.navigate-icon {
  display: block;
  font-size: 0.875rem;
}

.search-icon {
  margin: 0.5rem;
}

@media not all and (min-width: 48rem) {
  .search-icon {
    display: none;
  }
}

.search-input {
  padding: 0.375rem 0.75rem;
  font-size: inherit;
  width: 100%;
}

.search-input::-webkit-search-cancel-button {
  display: none;
}

@media not all and (min-width: 48rem) {
  .search-input {
    padding: 0.375rem 0.25rem;
  }
}

.search-actions {
  display: flex;
  gap: 0.25rem;
}

@media (any-pointer: coarse) {
  .search-actions {
    gap: 0.5rem;
  }
}

@media (min-width: 48rem) {
  .search-actions.before {
    display: none;
  }
}

.search-actions button {
  padding: 0.5rem;
}

.search-actions button:not([disabled]):hover,
.toggle-layout-button.detailed-list {
  color: var(--vp-c-brand-1);
}

.search-actions button.clear-button:disabled {
  opacity: 0.37;
}

.search-loading {
  visibility: hidden;
  margin: 0.5rem;
  width: 1.125rem;
  height: 1.125rem;
  flex: none;
  border: 2px solid var(--vp-c-divider);
  border-top-color: var(--vp-c-brand-1);
  border-radius: 50%;
}

.search-loading.active {
  visibility: visible;
  animation: local-search-loading 0.8s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .search-loading.active {
    animation: none;
  }
}

@keyframes local-search-loading {
  to {
    transform: rotate(360deg);
  }
}

.search-keyboard-shortcuts {
  font-size: 0.8rem;
  opacity: 75%;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  line-height: 1.09375;
}

.search-keyboard-shortcuts span {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

@media not all and (min-width: 48rem) {
  .search-keyboard-shortcuts {
    display: none;
  }
}

.search-keyboard-shortcuts kbd {
  background: rgba(128, 128, 128, 0.1);
  border-radius: 0.25rem;
  padding: 0.1875rem 0.375rem;
  min-width: 1.5rem;
  display: inline-block;
  text-align: center;
  vertical-align: middle;
  border: 1px solid rgba(128, 128, 128, 0.15);
  box-shadow: 0 2px 2px 0 rgba(0, 0, 0, 0.1);
}

.results {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.result {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  border-radius: 0.25rem;
  transition: none;
  line-height: 1;
  border: solid 2px var(--vp-local-search-result-border);
  outline: none;
}

.result > div {
  margin: 0.75rem;
  width: 100%;
  overflow: hidden;
}

@media not all and (min-width: 48rem) {
  .result > div {
    margin: 0.5rem;
  }
}

.titles {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  position: relative;
  z-index: 1001;
  padding: 0.125rem 0;
}

.title {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.title.main {
  font-weight: 500;
}

.title-icon {
  opacity: 0.5;
  font-weight: 500;
  color: var(--vp-c-brand-1);
}

.title svg {
  opacity: 0.5;
}

.result.selected {
  --vp-local-search-result-bg: var(--vp-local-search-result-selected-bg);
  border-color: var(--vp-local-search-result-selected-border);
}

.excerpt-wrapper {
  position: relative;
}

.excerpt {
  font-size: 0.875rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
  opacity: 75%;
  pointer-events: none;
  max-height: 8.75rem;
  overflow: hidden;
  position: relative;
  margin-top: 0.25rem;
}

.result.selected .excerpt {
  opacity: 1;
}

.titles :deep(mark),
.excerpt :deep(mark) {
  background-color: var(--vp-local-search-highlight-bg);
  color: var(--vp-local-search-highlight-text);
  border-radius: 0.125rem;
  padding: 0 0.125rem;
}

.result.selected .titles,
.result.selected .title-icon {
  color: var(--vp-c-brand-1) !important;
}

.no-results {
  font-size: 0.9rem;
  text-align: center;
  padding: 0.75rem;
}

svg {
  flex: none;
}
</style>
