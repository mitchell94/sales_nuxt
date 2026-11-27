<script setup lang="ts">
import type { CashSessionSummary } from '~/types/cash'
import type { InventoryItem } from '~/types/inventory'

definePageMeta({ layout: 'home', middleware: 'auth' })
useSeoMeta({ title: 'Ventas | Inicio', robots: 'noindex, nofollow' })

const { api } = useApi()
const { formatCurrency } = useCurrencyFormatter()
const isLoading = ref(true)
const loadError = ref('')
const products = ref<InventoryItem[]>([])
const cashSession = ref<CashSessionSummary | null>(null)

const loadDashboard = async () => {
  isLoading.value = true
  loadError.value = ''
  try {
    const [inventoryResponse, cashResponse] = await Promise.all([
      api<{ success: boolean; items: InventoryItem[] }>('/inventory/items', {
        method: 'GET',
        query: { page: '1', limit: '100', isActive: 'true' },
      }),
      api<{ success: boolean; cashSession: CashSessionSummary | null }>(
        '/cash-movements/current-session',
        { method: 'GET' },
      ),
    ])
    products.value = inventoryResponse.items ?? []
    cashSession.value = cashResponse.cashSession ?? null
  } catch {
    loadError.value = 'No se pudo cargar el resumen. Intenta actualizar la página.'
  } finally {
    isLoading.value = false
  }
}

const lowStockCount = computed(
  () => products.value.filter((product) => product.isLowStock).length,
)

onMounted(loadDashboard)
</script>

<template>
  <section class="index-section">
    <div class="container-fluid dashboard">
      <div class="dashboard-heading">
        <div>
          <p class="eyebrow">OPERACIÓN DEL NEGOCIO</p>
          <h1 class="page-title">Inicio</h1>
          <p class="text-muted">Administra tus ventas, productos, existencias y caja desde un solo lugar.</p>
        </div>
        <button class="btn btn-outline-primary" type="button" @click="loadDashboard">
          <i class="las la-sync-alt" aria-hidden="true"></i> Actualizar
        </button>
      </div>

      <p v-if="loadError" class="alert alert-warning" role="status">{{ loadError }}</p>

      <div class="row gx-3 gy-3 mb-4">
        <div class="col-12 col-md-6 col-xl-4">
          <article class="card summary-card h-100">
            <div class="card-body">
              <div class="summary-icon"><i class="las la-boxes" aria-hidden="true"></i></div>
              <p class="summary-label">Productos activos</p>
              <p class="summary-value">{{ isLoading ? '—' : products.length }}</p>
              <NuxtLink to="/home/inventory" class="summary-link">Administrar productos <i class="las la-arrow-right" aria-hidden="true"></i></NuxtLink>
            </div>
          </article>
        </div>
        <div class="col-12 col-md-6 col-xl-4">
          <article class="card summary-card h-100">
            <div class="card-body">
              <div class="summary-icon warning"><i class="las la-exclamation-triangle" aria-hidden="true"></i></div>
              <p class="summary-label">Productos con stock bajo</p>
              <p class="summary-value">{{ isLoading ? '—' : lowStockCount }}</p>
              <NuxtLink to="/home/inventory" class="summary-link">Revisar inventario <i class="las la-arrow-right" aria-hidden="true"></i></NuxtLink>
            </div>
          </article>
        </div>
        <div class="col-12 col-md-6 col-xl-4">
          <article class="card summary-card h-100">
            <div class="card-body">
              <div class="summary-icon" :class="{ warning: !cashSession }"><i class="las la-cash-register" aria-hidden="true"></i></div>
              <p class="summary-label">Caja</p>
              <p class="summary-value state-value">{{ isLoading ? '—' : cashSession ? 'Abierta' : 'Cerrada' }}</p>
              <p v-if="cashSession" class="summary-detail">Saldo esperado {{ formatCurrency(cashSession.expectedAmount) }}</p>
              <NuxtLink to="/home/cash-movements" class="summary-link">Ir a caja <i class="las la-arrow-right" aria-hidden="true"></i></NuxtLink>
            </div>
          </article>
        </div>
      </div>

      <section class="card quick-actions">
        <div class="card-head"><h2 class="card-title">Accesos rápidos</h2></div>
        <div class="card-body">
          <NuxtLink to="/home/billing" class="quick-action"><i class="las la-shopping-cart" aria-hidden="true"></i><span><strong>Registrar una venta</strong><small>Cobra productos y emite comprobantes</small></span><i class="las la-angle-right arrow" aria-hidden="true"></i></NuxtLink>
          <NuxtLink to="/home/cash-movements" class="quick-action"><i class="las la-cash-register" aria-hidden="true"></i><span><strong>Control de caja</strong><small>Apertura, movimientos y cierre</small></span><i class="las la-angle-right arrow" aria-hidden="true"></i></NuxtLink>
          <NuxtLink to="/home/inventory" class="quick-action"><i class="las la-cubes" aria-hidden="true"></i><span><strong>Productos e inventario</strong><small>Catálogo, existencias y compras</small></span><i class="las la-angle-right arrow" aria-hidden="true"></i></NuxtLink>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped>
.dashboard-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
.eyebrow { color: var(--color-primary); font-size: .72rem; font-weight: 700; letter-spacing: .08em; margin: 0 0 .4rem; }
.summary-card .card-body { padding: 1.25rem; }
.summary-icon { align-items: center; background: color-mix(in srgb, var(--color-primary) 12%, white); border-radius: .75rem; color: var(--color-primary); display: flex; font-size: 1.35rem; height: 2.75rem; justify-content: center; margin-bottom: 1rem; width: 2.75rem; }
.summary-icon.warning { background: color-mix(in srgb, #d99a20 14%, white); color: #a56b00; }
.summary-label, .summary-detail { color: var(--color-text-muted); font-size: .88rem; margin: 0; }
.summary-value { color: var(--color-dark); font-size: 1.8rem; font-weight: 700; margin: .25rem 0 .8rem; }
.summary-value.state-value { font-size: 1.4rem; }
.summary-link { color: var(--color-primary); font-size: .85rem; font-weight: 600; text-decoration: none; }
.summary-link i { margin-left: .2rem; }
.quick-actions .card-body { padding: 0 1rem; }
.quick-action { align-items: center; border-top: 1px solid var(--color-border); color: var(--color-text); display: flex; gap: .9rem; padding: 1rem .25rem; text-decoration: none; }
.quick-action > i:first-child { color: var(--color-primary); font-size: 1.4rem; }
.quick-action span { display: grid; gap: .2rem; }
.quick-action small { color: var(--color-text-muted); }
.quick-action .arrow { color: var(--color-text-muted); margin-left: auto; }
@media (max-width: 575px) { .dashboard-heading { align-items: stretch; flex-direction: column; } }
</style>
