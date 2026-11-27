<script setup lang="ts">
// imports
import EntryForm from '~/components/home/inventory/lots/EntryForm.vue'
import Pagination from '~/components/home/Pagination.vue'

import type { InventoryItem, InventoryLot } from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'


// composables
const { getInventoryItems } = useInventoryItems()
const { getInventoryLots } = useInventoryLots()

const { can } = useAuthorization()
const { getStatusBadgeClass, translateStatus } = useUiLabels()

// data
const items = ref<InventoryItem[]>([])
const lots = ref<InventoryLot[]>([])
const inventoryItemId = ref('')
const status = ref('')
const onlyAvailable = ref('true')
const pagination = ref<PaginationMeta | null>(null)
const { page, limit, nextPage, prevPage, changeLimit, getPaginationFallback } = usePagination()
const isEntryFormOpen = ref(false)

// functions
const loadItems = async () => {
  const response = await getInventoryItems({ isActive: 'true' })
  if (response.success) {
    items.value = response.items
  }
}

const loadLots = async () => {
  const response = await getInventoryLots({
    inventoryItemId: inventoryItemId.value || null,
    status: status.value || null,
    onlyAvailable: onlyAvailable.value || null,
    page: String(page.value),
    limit: String(limit.value),
  })

  if (response.success) {
    lots.value = response.lots
    pagination.value = response.pagination ?? getPaginationFallback(response.lots.length)
  }
}

const resetAndLoadLots = () => {
  if (page.value !== 1) {
    page.value = 1
    return
  }

  loadLots()
}

const openEntryForm = () => {
  isEntryFormOpen.value = true
}

const closeEntryForm = () => {
  isEntryFormOpen.value = false
}

const handleEntrySaved = () => {
  closeEntryForm()
  loadLots()
  loadItems()
}

// computed
const canCreateEntries = computed(() => can('inventory.entries.create'))

// watchers
watch([inventoryItemId, status, onlyAvailable], () => {
  resetAndLoadLots()
})

watch([page, limit], () => {
  loadLots()
})

// lifecycle
onMounted(() => {
  loadItems()
  loadLots()
})

onActivated(() => {
  loadItems()
  loadLots()
})

onBeforeRouteLeave(() => {
  closeEntryForm()
})

</script>

<template>
  <div class="section-container">
    <div class="card card-form">
        <div class="card-body">
          <div class="mb-3 d-flex justify-content-end" v-if="canCreateEntries">
            <button class="btn btn-primary-cd" @click="openEntryForm">
              <span class="las la-plus me-1" aria-hidden="true"></span>Nueva entrada
            </button>
          </div>
          <div class="row gx-3 align-items-end">
            <div class="col-md-5">
              <label class="form-label">Producto</label>
              <select v-model="inventoryItemId" class="form-select">
                <option value="">Todos</option>
                <option v-for="item in items" :key="item.id" :value="item.id">
                  {{ item.name }}{{ item.sku ? ` - ${item.sku}` : '' }}
                </option>
              </select>
            </div>
            <div class="col-md-3 mt-3 mt-md-0">
              <label class="form-label">Estado</label>
              <select v-model="status" class="form-select">
                <option value="">Todos</option>
                <option value="active">Activo</option>
                <option value="depleted">Agotado</option>
                <option value="blocked">Bloqueado</option>
              </select>
            </div>
            <div class="col-md-4 mt-3 mt-md-0">
              <label class="form-label">Disponibilidad</label>
              <select v-model="onlyAvailable" class="form-select">
                <option value="true">Solo con stock</option>
                <option value="false">Todos</option>
              </select>
            </div>
          </div>

          <div class="table-responsive mt-3">
            <table class="table table-sm table-bordered cd-data-table">
              <thead>
                <tr>
                  <th>MATERIAL</th>
                  <th>LOTE</th>
                  <th>VENCE</th>
                  <th>INICIAL</th>
                  <th>DISPONIBLE</th>
                  <th>COSTO</th>
                  <th>ESTADO</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="lot in lots" :key="lot.id">
                  <td>{{ lot.inventoryItem.name }}</td>
                  <td>{{ lot.lotNumber }}</td>
                  <td>{{ lot.expirationDate || '-' }}</td>
                  <td>{{ lot.quantityInitial }}</td>
                  <td>{{ lot.quantityAvailable }}</td>
                  <td>{{ lot.costPerUnit ? `S/ ${Number(lot.costPerUnit).toFixed(2)}` : '-' }}</td>
                  <td>
                    <span v-if="lot.status" :class="getStatusBadgeClass(lot.status)">
                      {{ translateStatus(lot.status) }}
                    </span>
                    <span v-else>-</span>
                  </td>
                </tr>
                <tr v-if="lots.length === 0">
                  <td colspan="7" class="text-center text-muted py-3">Sin lotes registrados</td>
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
  <EntryForm
    v-if="canCreateEntries"
    :is-open="isEntryFormOpen"
    :items="items"
    @close="closeEntryForm"
    @saved="handleEntrySaved"
  />
</template>

<style scoped>
</style>
