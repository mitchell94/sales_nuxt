<script setup lang="ts">
// imports
import PurchaseForm from '~/components/home/inventory/purchases/PurchaseForm.vue'
import Pagination from '~/components/home/Pagination.vue'

import Swal from 'sweetalert2'

import type {
  InventoryItem,
  Purchase,
  Supplier,
} from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'


// composables
const { getInventoryItems } = useInventoryItems()
const { getSuppliers } = useInventorySuppliers()
const { getPurchases, cancelDraftPurchase } = useInventoryPurchases()

const { success, error } = useToast()
const { getStatusBadgeClass, translateStatus } = useUiLabels()
const { getRequestErrorMessage } = useRequestFeedback()

const { can } = useAuthorization()

const cancelGuard = useSubmitGuard({ idempotent: true })

// data
const items = ref<InventoryItem[]>([])
const suppliers = ref<Supplier[]>([])
const purchases = ref<Purchase[]>([])
const expandedPurchaseIds = ref<string[]>([])
const filterSupplierId = ref('')
const filterStatus = ref('')
const filterDocumentNumber = ref('')
const dateFrom = ref('')
const dateTo = ref('')
const pagination = ref<PaginationMeta | null>(null)
const { page, limit, nextPage, prevPage, changeLimit, getPaginationFallback } = usePagination()
const isPurchaseFormOpen = ref(false)
const selectedPurchase = ref<Purchase | null>(null)

// functions
const shouldKeepIdempotencyKey = (caughtError: any) => {
  const status = caughtError?.response?.status
  const code = caughtError?.data?.code || caughtError?.response?._data?.code
  return !status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS'
}

const loadInventoryItems = async () => {
  const response = await getInventoryItems({ isActive: 'true' })
  if (response.success) {
    items.value = response.items
  }
}

const loadSuppliers = async () => {
  const response = await getSuppliers({ isActive: 'true' })
  if (response.success) {
    suppliers.value = response.suppliers
  }
}

const loadPurchases = async () => {
  const response = await getPurchases({
    supplierId: filterSupplierId.value || null,
    status: filterStatus.value || null,
    documentNumber: filterDocumentNumber.value || null,
    dateFrom: dateFrom.value || null,
    dateTo: dateTo.value || null,
    page: String(page.value),
    limit: String(limit.value),
  })

  if (response.success) {
    purchases.value = response.purchases
    pagination.value = response.pagination ?? getPaginationFallback(response.purchases.length)
  }
}

const resetAndLoadPurchases = () => {
  if (page.value !== 1) {
    page.value = 1
    return
  }

  loadPurchases()
}

const openCreatePurchase = () => {
  selectedPurchase.value = null
  isPurchaseFormOpen.value = true
}

const openEditPurchase = (purchase: Purchase) => {
  selectedPurchase.value = purchase
  isPurchaseFormOpen.value = true
}

const closePurchaseForm = () => {
  isPurchaseFormOpen.value = false
  selectedPurchase.value = null
}

const handlePurchaseSaved = () => {
  closePurchaseForm()
  loadPurchases()
  loadInventoryItems()
  loadSuppliers()
}

const toggleExpandedPurchase = (purchaseId: string) => {
  if (expandedPurchaseIds.value.includes(purchaseId)) {
    expandedPurchaseIds.value = expandedPurchaseIds.value.filter((id) => id !== purchaseId)
    return
  }

  expandedPurchaseIds.value.push(purchaseId)
}

const openCancel = async (purchase: Purchase) => {
  const result = await Swal.fire({
    title: 'Cancelar compra borrador',
    text: 'La compra quedará cancelada y no generará lotes ni movimientos.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Sí, cancelar',
    cancelButtonText: 'Volver',
  })

  if (!result.isConfirmed) return

  try {
    await cancelGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
      try {
        const response = await cancelDraftPurchase(purchase.id, { idempotencyKey })
        if (response.success) {
          success('Compra borrador cancelada')
          loadPurchases()
        }
      } catch (caughtError) {
        if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
        throw caughtError
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo cancelar la compra'))
  }
}

// computed
const canManagePurchases = computed(() => can('inventory.purchases.create') || can('inventory.purchases.update'))

// watchers
watch([filterSupplierId, filterStatus, filterDocumentNumber, dateFrom, dateTo], () => {
  resetAndLoadPurchases()
})

watch([page, limit], () => {
  loadPurchases()
})

// lifecycle
onMounted(() => {
  loadInventoryItems()
  loadSuppliers()
  loadPurchases()
})

onActivated(() => {
  loadInventoryItems()
  loadSuppliers()
  loadPurchases()
})

onBeforeRouteLeave(() => {
  closePurchaseForm()
})

</script>

<template>
  <div class="section-container">
    <div class="card card-form">
        <div class="card-body">
          <div class="mb-3 d-flex justify-content-end" v-if="canManagePurchases">
            <button class="btn btn-primary-cd" @click="openCreatePurchase">
              <span class="las la-plus me-1" aria-hidden="true"></span>Nueva
            </button>
          </div>
          <div class="row gx-3 align-items-end">
            <div class="col-md-4">
              <label class="form-label">Proveedor</label>
              <select v-model="filterSupplierId" class="form-select">
                <option value="">Todos</option>
                <option v-for="supplier in suppliers" :key="supplier.id" :value="supplier.id">
                  {{ supplier.name }}
                </option>
              </select>
            </div>
            <div class="col-md-3 mt-3 mt-md-0">
              <label class="form-label">Estado</label>
              <select v-model="filterStatus" class="form-select">
                <option value="">Todos</option>
                <option value="received">Recibida</option>
                <option value="draft">Borrador</option>
                <option value="cancelled">Cancelada</option>
              </select>
            </div>
            <div class="col-md-5 mt-3 mt-md-0">
              <label class="form-label">Documento</label>
              <input v-model="filterDocumentNumber" type="text" class="form-control" />
            </div>
          </div>

          <div class="row gx-3">
            <div class="col-md-6 mt-3">
              <label class="form-label">Desde</label>
              <input v-model="dateFrom" type="date" class="form-control" />
            </div>
            <div class="col-md-6 mt-3">
              <label class="form-label">Hasta</label>
              <input v-model="dateTo" type="date" class="form-control" />
            </div>
          </div>

          <div class="table-responsive mt-3">
            <table class="table table-sm table-bordered cd-data-table">
              <thead>
                <tr>
                  <th>VER</th>
                  <th>FECHA</th>
                  <th>PROVEEDOR</th>
                  <th>DOCUMENTO</th>
                  <th>ESTADO</th>
                  <th>ITEMS</th>
                  <th>CANTIDAD</th>
                  <th v-if="can('inventory.purchases.update') || can('inventory.purchases.cancel')" class="table-actions">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                <template v-for="purchase in purchases" :key="purchase.id">
                  <tr>
                    <td>
                      <button
                        class="btn btn-sm btn-out-secondary-cd"
                        title="Ver detalle de compra"
                        aria-label="Ver detalle de compra"
                        @click="toggleExpandedPurchase(purchase.id)"
                      >
                        <i :class="expandedPurchaseIds.includes(purchase.id) ? 'las la-angle-up' : 'las la-angle-down'" aria-hidden="true"></i>
                      </button>
                    </td>
                    <td>{{ purchase.purchaseDate }}</td>
                    <td>{{ purchase.supplier.name }}</td>
                    <td>{{ purchase.documentNumber || purchase.documentType || '-' }}</td>
                    <td>
                      <span :class="getStatusBadgeClass(purchase.status)">
                        {{ translateStatus(purchase.status) }}
                      </span>
                    </td>
                    <td>{{ purchase.itemsCount }}</td>
                    <td>{{ purchase.totalQuantity }}</td>
                    <td v-if="can('inventory.purchases.update') || can('inventory.purchases.cancel')" class="table-actions">
                      <button
                        v-if="purchase.status === 'draft' && can('inventory.purchases.update')"
                        class="btn btn-sm btn-out-secondary-cd"
                        title="Editar compra"
                        aria-label="Editar compra"
                        @click="openEditPurchase(purchase)"
                      >
                        <i class="las la-pen" aria-hidden="true"></i>
                      </button>
                      <button
                        v-if="purchase.status === 'draft' && can('inventory.purchases.cancel')"
                        class="btn btn-sm btn-out-error-cd"
                        :disabled="cancelGuard.disabled"
                        title="Anular compra"
                        aria-label="Anular compra"
                        @click="openCancel(purchase)"
                      >
                        <i class="las la-ban" aria-hidden="true"></i>
                      </button>
                    </td>
                  </tr>
                  <tr v-if="expandedPurchaseIds.includes(purchase.id)">
                    <td :colspan="can('inventory.purchases.update') || can('inventory.purchases.cancel') ? 8 : 7" class="purchase-detail-cell">
                      <div class="table-responsive">
                        <table class="table table-sm table-bordered cd-data-table">
                          <thead class="table-light">
                            <tr>
                              <th>MATERIAL</th>
                              <th>PRESENTACIÓN</th>
                              <th>LOTE</th>
                              <th>VENCE</th>
                              <th>COMPRA</th>
                              <th>INVENTARIO</th>
                              <th>COSTO COMPRA</th>
                              <th>COSTO INV.</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-for="item in purchase.purchaseItems" :key="item.id">
                              <td>{{ item.inventoryItem.name }}</td>
                              <td>{{ item.purchasePresentationName || item.inventoryItem.unit || '-' }}</td>
                              <td>{{ item.lotNumber }}</td>
                              <td>{{ item.expirationDate || '-' }}</td>
                              <td>{{ item.purchaseQuantity || item.quantity }}</td>
                              <td>{{ item.inventoryQuantity || item.quantity }}</td>
                              <td>{{ item.purchaseUnitCost ? `S/ ${Number(item.purchaseUnitCost).toFixed(2)}` : '-' }}</td>
                              <td>{{ item.inventoryUnitCost ? `S/ ${Number(item.inventoryUnitCost).toFixed(2)}` : item.costPerUnit ? `S/ ${Number(item.costPerUnit).toFixed(2)}` : '-' }}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </td>
                  </tr>
                </template>
                <tr v-if="purchases.length === 0">
                  <td
                    :colspan="can('inventory.purchases.update') || can('inventory.purchases.cancel') ? 8 : 7"
                    class="text-center text-muted py-3"
                  >
                    Sin compras registradas
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <Pagination
            v-if="pagination"
            class="mt-3"
            :pagination="pagination"
            @prev="prevPage"
            @next="() => nextPage(pagination)"
            @changeLimit="changeLimit"
          />
        </div>
    </div>
  </div>
  <PurchaseForm
    v-if="canManagePurchases"
    :is-open="isPurchaseFormOpen"
    :purchase="selectedPurchase"
    :items="items"
    :suppliers="suppliers"
    @close="closePurchaseForm"
    @saved="handlePurchaseSaved"
  />
</template>

<style scoped>
.purchase-detail-cell {
  background: color-mix(in srgb, var(--color-surface-muted) 70%, transparent);
}

.purchase-detail-cell .table-responsive {
  max-width: 100%;
}
</style>
