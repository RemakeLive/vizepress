import { computed, ref, type Component } from 'vue';
import type { Data, RecordEntry } from './types.js';
import { searchData } from './validate.js';
export interface SiteProps extends Data {
  components: Record<string, Component>;
}
export function useSearch(props: SiteProps) {
  const query = ref('');
  const results = ref<RecordEntry[]>([]);
  let index: Promise<RecordEntry[]> | undefined;
  async function search(event: Event) {
    if (!(event.target instanceof HTMLInputElement)) return;
    query.value = event.target.value;
    if (!query.value.trim()) return;
    index ??= fetch(props.base + 'search.json')
      .then((response) => response.json())
      .then(searchData);
    const records = await index;
    results.value = records.filter(
      (item) =>
        item.lang === props.page.lang && item.text.toLowerCase().includes(query.value.trim().toLowerCase()),
    );
  }
  const navigation = computed(() => (query.value.trim() ? results.value : props.links));
  return { query, search, navigation };
}
