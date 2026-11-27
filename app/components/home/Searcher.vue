<script setup lang="ts">
defineOptions({
  inheritAttrs: false,
})

type SearcherItem = object & {
  _displayValue?: string
}

// props & emits
const modelValue = defineModel<unknown | null>()
// composables
const attrs = useAttrs()

const { displayField, placeholder, searchFn, inputClass, dropdownClass } = defineProps({
  searchFn: {
    type: Function as PropType<(text: string) => Promise<object[] | undefined | null>>,
    required: true,
  },
  displayField: { type: String, default: null },
  placeholder: { type: String, default: 'Buscar...' },
  inputClass: { type: [String, Array, Object], default: '' },
  dropdownClass: { type: [String, Array, Object], default: '' },
})

// data
const searchText = ref<string>('')
const results = ref<SearcherItem[]>([])
const showDropdown = ref<boolean>(false)

function debounce<TArgs extends unknown[]>(fn: (...args: TArgs) => void | Promise<void>, delay: number) {
  let timeout: ReturnType<typeof setTimeout> | undefined = undefined
  return (...args: TArgs) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => fn(...args), delay)
  }
}

const debouncedSearch = debounce(async (text: string) => {
  if (!text) {
    results.value = []
    showDropdown.value = false
    return
  }

  try {
    const data = await searchFn(text)
    results.value = data ?? []
    showDropdown.value = true
  } catch (error) {
    console.error('Search error:', error)
    results.value = []
    showDropdown.value = false
  }
}, 300)

// functions
function selectItem(item: SearcherItem) {
  const { _displayValue, ...rest } = item
  modelValue.value = rest
  showDropdown.value = false
  searchText.value = ''
}

const getNestedValue = (item: SearcherItem, levels: string[]) =>
  levels.reduce<unknown>((acc, key) => {
    if (!acc || typeof acc !== 'object') return undefined
    return (acc as Record<string, unknown>)[key]
  }, item)

// computed
const isEmpty = computed(() => results.value.length === 0)
const fieldLevels = computed(() => (typeof displayField === 'string' ? displayField.split('.') : []))

const processedList = computed<SearcherItem[]>(() =>
  results.value.map((item) => ({
    ...item,
    _displayValue: String(getNestedValue(item, fieldLevels.value) ?? ''),
  }) as SearcherItem),
)
</script>

<template>
  <div class="search-component">
    <input
      v-bind="attrs"
      type="text"
      :class="['form-control', 'search-input', inputClass, { 'search-input-open': showDropdown }]"
      :placeholder="placeholder"
      v-model="searchText"
      @keyup="debouncedSearch(searchText)"
    />

    <div
      v-if="showDropdown"
      :class="['search-body', dropdownClass]"
    >
      <ul class="list-unstyled overflow-auto mb-0 search-results">
        <li class="d-flex justify-content-center" v-if="isEmpty">No hay resultados</li>
        <li
          class="search-result-item"
          v-for="(item, index) in processedList"
          :key="index"
          @click="selectItem(item)"
        >
          {{ item._displayValue }}
        </li>
      </ul>
    </div>
  </div>

  <!-- EJEMPLO DE USO -->

  <!-- 

  <Searcher
    :search-fn="sarchData"
    :display-field="'item.label'"
    v-model="vModelField"
    placeholder="Buscar..."
  />

  -- In parent componente --
  const searchData = async (text) => {
    const response = await $fetch(url, {
      method: 'POST',
      body: { searchParam: text },
      headers: {
        Authorization: token,
      }
    })

    return response.listKey
  }

  -->
</template>

<style scoped>
.search-component {
  position: relative;
  width: 100%;
}

.search-input {
  width: 100%;
}

.search-input-open {
  border-bottom-left-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
}

.search-body {
  margin-top: 0;
  border: 1px solid var(--field-border);
  border-top: none;
  border-radius: 0 0 var(--field-radius) var(--field-radius);
  background-color: var(--field-bg);
  box-shadow: var(--field-shadow-focus);
  display: block;
  font-size: var(--field-font-size);
  position: absolute;
  width: 100%;
  z-index: 99;
}

.search-results {
  max-height: 150px;
}

.search-result-item {
  padding: 0.55rem 0.85rem;
  color: var(--field-color);
}

.search-result-item:hover {
  background-color: var(--color-primary);
  color: var(--color-on-brand);
  cursor: pointer;
}
</style>
