<script setup lang="ts">
// imports
import CashControl from '~/components/home/cash-movement/control/CashControl.vue'
import CashHistory from '~/components/home/cash-movement/history/CashHistory.vue'
import CashMovement from '~/components/home/cash-movement/movements/CashMovement.vue'
import CashOverview from '~/components/home/cash-movement/overview/CashOverview.vue'
import ExpenseManagement from '~/components/home/expenses/ExpenseManagement.vue'

definePageMeta({
  layout: 'home',
  middleware: 'auth',
})

// composables
useSeoMeta({
  title: 'Admin | Caja',
  robots: 'noindex, nofollow',
})

const { refreshCashState } = useCashMovement()

const sections = {
  overview: CashOverview,
  history: CashHistory,
  movement: CashMovement,
  control: CashControl,
  expenses: ExpenseManagement,
}

type SectionKey = keyof typeof sections
const tabs: { key: SectionKey; label: string; permission?: string }[] = [
  { key: 'overview', label: 'Resumen' },
  { key: 'control', label: 'Control' },
  { key: 'movement', label: 'Movimientos' },
  { key: 'expenses', label: 'Gastos', permission: 'expenses.list' },
  { key: 'history', label: 'Historial' },
]
const { can } = useAuthorization()

// data
const section = ref<SectionKey>('overview')

// computed
const visibleTabs = computed(() => tabs.filter((tab) => !tab.permission || can(tab.permission)))

// watchers
watchEffect(() => {
  if (!visibleTabs.value.some((tab) => tab.key === section.value)) section.value = visibleTabs.value[0]?.key || 'overview'
})

// lifecycle
onMounted(() => {
  refreshCashState()
})

onActivated(() => {
  refreshCashState()
})
</script>

<template>
  <section class="index-section">
    <div class="container-fluid">
      <h1 class="page-title">Caja</h1>

      <div class="module-tabs">
        <ul class="nav nav-pills" role="tablist" aria-label="Secciones de caja">
          <li v-for="tab in visibleTabs" :key="tab.key" class="nav-item">
            <button
              type="button"
              role="tab"
              class="nav-link"
              :aria-selected="section === tab.key"
              :class="{ active: section === tab.key }"
              @click="section = tab.key"
            >
              {{ tab.label }}
            </button>
          </li>
        </ul>
      </div>

      <div class="module-tab-content" role="tabpanel" tabindex="0">
        <KeepAlive>
          <component :is="sections[section]"></component>
        </KeepAlive>
      </div>
    </div>
  </section>
</template>
