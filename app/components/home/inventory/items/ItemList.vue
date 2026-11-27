<script setup lang="ts">
// imports
import Swal from 'sweetalert2'
import Pagination from '~/components/home/Pagination.vue'

import ItemDetailView from '~/components/home/inventory/items/ItemDetailView.vue'

import ItemForm from '~/components/home/inventory/items/ItemForm.vue'

import type { InventoryItem } from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'


// composables
const { getInventoryItems, deactivateInventoryItem } = useInventoryItems()

const { success, error } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()

const { can } = useAuthorization()
const { getStatusBadgeClass, translateStatus } = useUiLabels()

// data
const items = ref<InventoryItem[]>([])
const search = ref('')
const isActive = ref('true')
const pagination = ref<PaginationMeta | null>(null)
const { page, limit, nextPage, prevPage, changeLimit } = usePagination()
const isItemDetailOpen = ref(false)
const itemDetailId = ref<string | null>(null)
const isItemFormOpen = ref(false)
const selectedItem = ref<InventoryItem | null>(null)

// functions
const loadItems = async () => {
  const response = await getInventoryItems({
    search: search.value || null,
    isActive: isActive.value || null,
    page: String(page.value),
    limit: String(limit.value),
  })

  if (response.success) {
    items.value = response.items
    pagination.value = response.pagination ?? null
  }
}

const resetAndLoadItems = () => {
  if (page.value !== 1) {
    page.value = 1
    return
  }

  loadItems()
}

const openItemDetail = (id: string) => {
  itemDetailId.value = id
  isItemDetailOpen.value = true
}

const closeItemDetail = () => {
  isItemDetailOpen.value = false
  itemDetailId.value = null
}

const openCreateItem = () => {
  selectedItem.value = null
  isItemFormOpen.value = true
}

const openEditItem = (item: InventoryItem) => {
  selectedItem.value = item
  isItemFormOpen.value = true
}

const closeItemForm = () => {
  isItemFormOpen.value = false
  selectedItem.value = null
}

const handleItemSaved = () => {
  closeItemForm()
  loadItems()
}

const openRemove = async (item: InventoryItem) => {
  const result = await Swal.fire({
    title: 'Desactivar producto',
    text: 'Solo se podrá desactivar si no tiene historial de inventario registrado.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Sí, desactivar',
    cancelButtonText: 'Cancelar',
  })

  if (!result.isConfirmed) return

  try {
    const response = await deactivateInventoryItem(item.id)
    if (response.success) {
      success('Producto desactivado')
      loadItems()
    }
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo desactivar el producto'))
  }
}

// computed
const lowStockCount = computed(() => items.value.filter((item) => item.isLowStock).length)

const expiringCount = computed(() => items.value.filter((item) => (item.expiringLotCount ?? 0) > 0).length)

const visiblePagination = computed(() => {
  if (pagination.value) return pagination.value
  if (items.value.length === 0) return null

  return {
    total: items.value.length,
    page: 1,
    limit: limit.value,
    totalPages: 1,
  }
})

// watchers
watch(search, () => {
  resetAndLoadItems()
})

watch(isActive, () => {
  resetAndLoadItems()
})

watch([page, limit], () => {
  loadItems()
})

// lifecycle
onMounted(() => {
  loadItems()
})

onBeforeRouteLeave(() => {
  closeItemForm()
  closeItemDetail()
})

</script>

<template>
  <div class="section-container">
    <div class="card card-form">
      <div class="card-body">
        <div class="row gx-3 data-toolbar">
          <div class="col-12 col-md-5 order-1 order-md-1">
            <input v-model="search" type="text" class="form-control" placeholder="Buscar producto o SKU" />
          </div>
          <div class="col-12 col-md-3 order-2 order-md-2 mt-3 mt-md-0">
            <select v-model="isActive" class="form-select">
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>
          </div>
          <div class="col-12 col-md-auto ms-auto order-3 order-md-3 d-flex justify-content-end mt-3 mt-md-0" v-if="can('inventory.items.create')">
            <button class="btn btn-primary-cd" @click="openCreateItem">
              <span class="las la-plus me-1" aria-hidden="true"></span>Nuevo
            </button>
          </div>
        </div>

        <div class="row gx-3">
          <div class="col-md-6 mt-3">
            <div class="inventory-summary inventory-summary-warning">
              <span class="inventory-summary-label">Bajo stock</span>
              <strong>{{ lowStockCount }}</strong>
            </div>
          </div>
          <div class="col-md-6 mt-3">
            <div class="inventory-summary inventory-summary-info">
              <span class="inventory-summary-label">Con lotes por vencer</span>
              <strong>{{ expiringCount }}</strong>
            </div>
          </div>
        </div>

        <div class="table-responsive mt-3">
          <table class="table table-sm table-bordered cd-data-table">
            <thead>
              <tr>
                <th>MATERIAL</th>
                <th>SKU</th>
                <th>UNIDAD</th>
                <th>PRECIO VENTA</th>
                <th>STOCK</th>
                <th>STOCK MÍNIMO</th>
                <th>PRÓX. VENC.</th>
                <th>LOTE</th>
                <th>ESTADO</th>
                <th v-if="can('inventory.items.show') || can('inventory.items.update') || can('inventory.items.deactivate')" class="table-actions">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.id">
                <td>
                  <div class="fw-semibold">{{ item.name }}</div>
                  <small v-if="item.description" class="text-muted">{{ item.description }}</small>
                </td>
                <td>{{ item.sku || '-' }}</td>
                <td>{{ item.unit || '-' }}</td>
                <td>{{ item.salePrice !== null ? `S/ ${Number(item.salePrice).toFixed(2)}` : '-' }}</td>
                <td>
                  <span :class="{ 'text-warning fw-semibold': item.isLowStock }">
                    {{ item.totalAvailable ?? 0 }}
                  </span>
                </td>
                <td>{{ item.minStock ?? '-' }}</td>
                <td>{{ item.nextExpirationDate || '-' }}</td>
                <td>{{ item.trackByLot ? 'Sí' : 'No' }}</td>
                <td>
                  <span :class="getStatusBadgeClass(item.isActive ? 'active' : 'inactive')">
                    {{ translateStatus(item.isActive ? 'active' : 'inactive') }}
                  </span>
                </td>
                <td v-if="can('inventory.items.show') || can('inventory.items.update') || can('inventory.items.deactivate')" class="table-actions">
                  <button
                    v-if="can('inventory.items.show')"
                    class="btn btn-sm btn-out-dark-cd"
                    title="Ver insumo"
                    aria-label="Ver insumo"
                    @click="openItemDetail(item.id)"
                  >
                    <i class="las la-eye" aria-hidden="true"></i>
                  </button>
                  <button
                    v-if="can('inventory.items.update')"
                    class="btn btn-sm btn-out-secondary-cd"
                    title="Editar insumo"
                    aria-label="Editar insumo"
                    @click="openEditItem(item)"
                  >
                    <i class="las la-pen" aria-hidden="true"></i>
                  </button>
                  <button
                    v-if="item.isActive && can('inventory.items.deactivate')"
                    class="btn btn-sm btn-out-error-cd"
                    title="Desactivar insumo"
                    aria-label="Desactivar insumo"
                    @click="openRemove(item)"
                  >
                    <i class="las la-ban" aria-hidden="true"></i>
                  </button>
                </td>
              </tr>
              <tr v-if="items.length === 0">
                <td
                  :colspan="
                    can('inventory.items.show') ||
                    can('inventory.items.update') ||
                    can('inventory.items.deactivate')
                      ? 10
                      : 9
                  "
                  class="text-center text-muted py-3"
                >
                  Sin productos registrados
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <Pagination
          v-if="visiblePagination"
          class="mt-3"
          :pagination="visiblePagination"
          @prev="prevPage"
          @next="() => nextPage(visiblePagination)"
          @changeLimit="changeLimit"
        />
      </div>
    </div>
    <ItemForm
      v-if="can('inventory.items.create') || can('inventory.items.update')"
      :is-open="isItemFormOpen"
      :item="selectedItem"
      @close="closeItemForm"
      @saved="handleItemSaved"
    />
    <ItemDetailView
      v-if="can('inventory.items.show')"
      :is-open="isItemDetailOpen"
      :item-id="itemDetailId"
      @close="closeItemDetail"
    />
  </div>
</template>

<style scoped>
.inventory-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 0.9rem;
  border-radius: 0.5rem;
}

.inventory-summary-label {
  font-size: 0.92rem;
  color: var(--color-dark);
}

.inventory-summary-warning {
  background: var(--color-warning-soft);
}

.inventory-summary-info {
  background: var(--color-info-soft);
}

</style>
