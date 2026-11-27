<script setup lang="ts">
// imports
import MovementForm from '~/components/home/inventory/movements/MovementForm.vue'
import Pagination from '~/components/home/Pagination.vue'

import type {
  InventoryItem,
  InventoryLot,
  InventoryMovement,
} from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'


// composables
const { getInventoryItems } = useInventoryItems()
const { getInventoryLots } = useInventoryLots()
const { getInventoryMovements } = useInventoryMovements()

const { can } = useAuthorization()
const { translateInventoryMovementType } = useUiLabels()

// stores
const inventoryMovementStore = useInventoryMovementStore()

// data
const items = ref<InventoryItem[]>([])
const lots = ref<InventoryLot[]>([])
const movements = ref<InventoryMovement[]>([])
const filterLotId = ref('')
const filterType = ref('')
const dateFrom = ref('')
const dateTo = ref('')
const pagination = ref<PaginationMeta | null>(null)
  
const { page, limit, nextPage, prevPage, changeLimit, getPaginationFallback } = usePagination()
const isMovementFormOpen = ref(false)

// functions
const loadInventoryItems = async () => {
  const response = await getInventoryItems({ isActive: 'true' })
  if (response.success) {
    items.value = response.items
  }
}

const loadFilterLots = async () => {
  const response = await getInventoryLots({
    onlyAvailable: 'true',
  })

  if (response.success) {
    lots.value = response.lots
  }
}

const loadMovements = async () => {
  const response = await getInventoryMovements({
    inventoryLotId: filterLotId.value || null,
    type: filterType.value || null,
    dateFrom: dateFrom.value || null,
    dateTo: dateTo.value || null,
    page: String(page.value),
    limit: String(limit.value),
  })

  if (response.success) {
    movements.value = response.movements
    pagination.value = response.pagination ?? getPaginationFallback(response.movements.length)
  }
}

const resetAndLoadMovements = () => {
  if (page.value !== 1) {
    page.value = 1
    return
  }

  loadMovements()
}

const openMovementForm = () => {
  isMovementFormOpen.value = true
}

const closeMovementForm = () => {
  isMovementFormOpen.value = false
}

const handleMovementSaved = () => {
  closeMovementForm()
  loadFilterLots()
  loadMovements()
  loadInventoryItems()
  inventoryMovementStore.refresh()
}

// computed
const canCreateMovements = computed(() => can('inventory.movements.create'))
const formmattedMovements = computed(() => {
  return movements.value.map((movement) => {
    return {
      ...movement,
      typeSpanish: translateInventoryMovementType(movement.type),
    }
  })
})

// watchers
watch([filterLotId, filterType, dateFrom, dateTo], () => {
  resetAndLoadMovements()
})

watch([page, limit], () => {
  loadMovements()
})

// lifecycle
onMounted(() => {
  loadInventoryItems()
  loadFilterLots()
  loadMovements()
})

onActivated(() => {
  loadInventoryItems()
  loadFilterLots()
  loadMovements()
})

onBeforeRouteLeave(() => {
  closeMovementForm()
})

</script>

<template>
  <div class="section-container">
    <div class="card card-form">
        <div class="card-body">
          <div class="mb-3 d-flex justify-content-end" v-if="canCreateMovements">
            <button class="btn btn-primary-cd" @click="openMovementForm">
              <span class="las la-plus me-1" aria-hidden="true"></span>Nueva salida
            </button>
          </div>
          <div class="row gx-3 align-items-end">
            <div class="col-md-3">
              <label class="form-label">Lote</label>
              <select v-model="filterLotId" class="form-select">
                <option value="">Todos</option>
                <option v-for="lot in lots" :key="lot.id" :value="lot.id">
                  {{ lot.lotNumber }}
                </option>
              </select>
            </div>
            <div class="col-md-3 mt-3 mt-md-0">
              <label class="form-label">Tipo</label>
              <select v-model="filterType" class="form-select">
                <option value="">Todos</option>
                <option value="consumption">Consumo</option>
                <option value="loss">Merma</option>
                <option value="adjustment_out">Ajuste negativo</option>
                <option value="manual_entry">Entrada manual</option>
                <option value="adjustment_in">Ajuste positivo</option>
                <option value="purchase_entry">Compra</option>
              </select>
            </div>
            <div class="col-md-3 mt-3 mt-md-0">
              <label class="form-label">Desde</label>
              <input v-model="dateFrom" type="date" class="form-control" />
            </div>
            <div class="col-md-3 mt-3 mt-md-0">
              <label class="form-label">Hasta</label>
              <input v-model="dateTo" type="date" class="form-control" />
            </div>
          </div>

          <div class="table-responsive mt-3">
            <table class="table table-sm table-bordered cd-data-table">
              <thead>
                <tr>
                  <th>FECHA</th>
                  <th>TIPO</th>
                  <th>PRODUCTO</th>
                  <th>LOTE</th>
                  <th>CANTIDAD</th>
                  <th>REGISTRADO POR</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="movement in formmattedMovements" :key="movement.id">
                  <td>{{ movement.movementDate }}</td>
                  <td>{{ movement.typeSpanish }}</td>
                  <td>{{ movement.inventoryLot?.inventoryItem?.name || '-' }}</td>
                  <td>{{ movement.inventoryLot?.lotNumber || '-' }}</td>
                  <td>{{ movement.quantity }}</td>
                  <td>{{ movement.performedBy?.fullName || movement.performedBy?.username || '-' }}</td>
                </tr>
                <tr v-if="movements.length === 0">
                  <td
                    :colspan="6"
                    class="text-center text-muted py-3"
                  >
                    Sin movimientos registrados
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
  <MovementForm
    v-if="canCreateMovements"
    :is-open="isMovementFormOpen"
    :items="items"
    @close="closeMovementForm"
    @saved="handleMovementSaved"
  />
</template>

<style scoped>
</style>
