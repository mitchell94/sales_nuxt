<script setup lang="ts">
// imports
import InvoiceList from '~/components/home/billing/invoices/InvoiceList.vue'
import DirectBillingForm from '~/components/home/billing/direct-sales/DirectBillingForm.vue'

definePageMeta({
  layout: 'home',
  middleware: 'auth',
})

// composables
useSeoMeta({
  title: 'Ventas',
  robots: 'noindex, nofollow',
})

const { canAny } = useAuthorization()
const { getCurrentSession } = useCashMovement()

type SectionKey = keyof typeof sections

// stores
const invoiceStore = useInvoiceStore()
const cashStore = useCashStore()
const authStore = useAuthStore()

const sections = {
  directBilling: DirectBillingForm,
  invoiceList: InvoiceList,
}

const tabs: { key: SectionKey; label: string; permissions: string[] }[] = [
  {
    key: 'directBilling',
    label: 'Venta directa',
    permissions: ['charges.create'],
  },
  {
    key: 'invoiceList',
    label: 'Lista',
    permissions: ['invoices.list'],
  },
]

// data
const activeSection = ref<SectionKey>('directBilling')

// functions
const hasPermission = (permission: string) => authStore.permissions.includes(permission)

const loadCashSession = async () => {
  if (!canViewCash.value) {
    cashStore.clearCurrentSession()
    return
  }

  const response = await getCurrentSession()

  if (response.success) {
    response.cashSession
      ? cashStore.setCurrentSession(response.cashSession)
      : cashStore.clearCurrentSession()
  }
}

// computed
const visibleTabs = computed(() => tabs.filter((tab) => canAny(tab.permissions)))
const canViewCash = computed(() =>
  ['cash-movements.list', 'cash-movements.create', 'cash-movements.invalidate'].some((permission) =>
    hasPermission(permission),
  ),
)
const currentSession = computed(() => cashStore.currentSession)
const hasSession = computed(() => !!currentSession.value)

// watchers
watchEffect(() => {
  if (!visibleTabs.value.some((tab) => tab.key === activeSection.value)) {
    activeSection.value = visibleTabs.value[0]?.key ?? 'directBilling'
  }
})

// lifecycle
onMounted(() => {
  loadCashSession()
})

onBeforeRouteLeave(() => {
  invoiceStore.closeModal()
})
</script>

<template>
  <section class="index-section">
    <div class="container-fluid">
      <h1 class="page-title">Ventas</h1>
      <div class="module-tabs">
        <ul class="nav nav-pills" role="tablist" aria-label="Secciones de ventas">
          <li v-for="tab in visibleTabs" :key="tab.key" class="nav-item">
            <button
              type="button"
              role="tab"
              class="nav-link"
              :aria-selected="activeSection === tab.key"
              :class="{ active: activeSection === tab.key }"
              @click="activeSection = tab.key"
            >
              {{ tab.label }}
            </button>
          </li>
        </ul>
      </div>
      <div v-if="!hasSession" class="billing-help alert alert-warning" role="status">
        <div class="small">
          Para registrar ingresos, primero debe abrirse una caja desde el módulo de
          <strong>caja > control</strong>.
        </div>
      </div>
      <div class="billing-help alert alert-info" role="note">
        <div class="small">
          Registra productos del inventario, cobra la operación y emite comprobantes cuando corresponda.
        </div>
      </div>
      <div class="module-tab-content" role="tabpanel" tabindex="0">
        <KeepAlive>
          <component :is="sections[activeSection]"></component>
        </KeepAlive>
      </div>
    </div>
  </section>
</template>
<style scoped>
.billing-help {
  margin-bottom: var(--section-stack-gap);
}

@media (min-width: 768px) {
  .billing-help {
    margin-bottom: var(--section-stack-gap-lg);
  }
}
</style>
