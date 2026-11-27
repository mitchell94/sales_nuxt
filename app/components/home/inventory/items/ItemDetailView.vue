<script setup lang="ts">
// imports
import Swal from 'sweetalert2'
import Pagination from '~/components/home/Pagination.vue'

import type {
  InventoryItem,
  InventoryItemPresentation,
  InventoryItemPresentationUpsertInput,
  InventoryLot,
  InventoryMovement,
} from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'

// props & emits
const props = defineProps<{
  isOpen: boolean
  itemId: string | null
}>()

const emit = defineEmits<{
  close: []
}>()

// composables
const {
  getInventoryItemSummary,
  getInventoryItemLots,
  getInventoryItemMovements,
  getInventoryItemPresentations,
  createInventoryItemPresentation,
  updateInventoryItemPresentation,
  deactivateInventoryItemPresentation,
} = useInventoryItems()

const { success, info, error, warning } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()

const { can } = useAuthorization()
const { getStatusBadgeClass, translateStatus, translateInventoryMovementType } = useUiLabels()

const presentationSubmitGuard = useSubmitGuard()

// data
const item = ref<InventoryItem | null>(null)
const lots = ref<InventoryLot[]>([])
const movements = ref<InventoryMovement[]>([])
const lotsPagination = ref<PaginationMeta | null>(null)
const movementsPagination = ref<PaginationMeta | null>(null)
const lotsLoading = ref(false)
const movementsLoading = ref(false)
const lotsPager = usePagination()
const movementsPager = usePagination()
const presentations = ref<InventoryItemPresentation[]>([])
const loading = ref(false)
const loadingPresentations = ref(false)
const editingPresentationId = ref('')
const presentationName = ref('')
const conversionFactor = ref<number | null>(null)
const presentationNotes = ref('')
const presentationIsActive = ref(true)

// functions
const resetPresentationForm = () => {
  editingPresentationId.value = ''
  presentationName.value = ''
  conversionFactor.value = null
  presentationNotes.value = ''
  presentationIsActive.value = true
}

const loadPresentations = async (id: string) => {
  if (!can('inventory.presentations.list')) {
    presentations.value = []
    return
  }

  loadingPresentations.value = true

  try {
    const response = await getInventoryItemPresentations(id)
    if (response.success) {
      presentations.value = response.presentations
    }
  } catch (caughtError) {
    presentations.value = []
    error(getRequestErrorMessage(caughtError, 'No se pudieron cargar las presentaciones de compra'))
  } finally {
    loadingPresentations.value = false
  }
}

const loadItem = async (id: string) => {
  loading.value = true

  try {
    const response = await getInventoryItemSummary(id)
    if (response.success) {
      item.value = response.item
    }
  } catch (caughtError) {
    item.value = null
    error(getRequestErrorMessage(caughtError, 'No se pudo cargar el detalle del producto'))
  } finally {
    loading.value = false
  }
}

const loadLots = async (id: string) => {
  lotsLoading.value = true
  try {
    const response = await getInventoryItemLots(id, {
      page: String(lotsPager.page.value),
      limit: String(lotsPager.limit.value),
    })
    if (response.success) {
      lots.value = response.lots
      lotsPagination.value = response.pagination ?? lotsPager.getPaginationFallback(response.lots.length)
      if (lotsPagination.value && lotsPager.page.value > lotsPagination.value.totalPages && lotsPagination.value.totalPages > 0) {
        lotsPager.page.value = lotsPagination.value.totalPages
      }
    }
  } catch (caughtError) {
    lots.value = []
    lotsPagination.value = null
    error(getRequestErrorMessage(caughtError, 'No se pudieron cargar los lotes del producto'))
  } finally {
    lotsLoading.value = false
  }
}

const loadMovements = async (id: string) => {
  movementsLoading.value = true
  try {
    const response = await getInventoryItemMovements(id, {
      page: String(movementsPager.page.value),
      limit: String(movementsPager.limit.value),
    })
    if (response.success) {
      movements.value = response.movements
      movementsPagination.value = response.pagination ?? movementsPager.getPaginationFallback(response.movements.length)
      if (movementsPagination.value && movementsPager.page.value > movementsPagination.value.totalPages && movementsPagination.value.totalPages > 0) {
        movementsPager.page.value = movementsPagination.value.totalPages
      }
    }
  } catch (caughtError) {
    movements.value = []
    movementsPagination.value = null
    error(getRequestErrorMessage(caughtError, 'No se pudieron cargar los movimientos del producto'))
  } finally {
    movementsLoading.value = false
  }
}

const getPresentationPayload = (): InventoryItemPresentationUpsertInput => ({
  name: presentationName.value.trim(),
  conversionFactor: Number(conversionFactor.value),
  notes: presentationNotes.value || null,
  isActive: presentationIsActive.value,
})

const submitPresentation = async () => {
  await presentationSubmitGuard.submit(async () => {
    if (!item.value) return
    if (!presentationName.value.trim()) return warning('Nombre de presentación es obligatorio')
    if (!conversionFactor.value || conversionFactor.value <= 0) {
      return warning('La equivalencia debe ser mayor que cero')
    }

    try {
      if (isEditingPresentation.value) {
        const response = await updateInventoryItemPresentation(
          editingPresentationId.value,
          getPresentationPayload(),
        )
        if (response.success) {
          info('Presentación actualizada')
        }
      } else {
        const response = await createInventoryItemPresentation(
          item.value.id,
          getPresentationPayload(),
        )
        if (response.success) {
          success('Presentación registrada')
        }
      }

      resetPresentationForm()
      loadPresentations(item.value.id)
    } catch (caughtError) {
      error(
        getRequestErrorMessage(
          caughtError,
          isEditingPresentation.value
            ? 'No se pudo actualizar la presentación'
            : 'No se pudo registrar la presentación',
        ),
      )
    }
  })
}

const openEditPresentation = (presentation: InventoryItemPresentation) => {
  editingPresentationId.value = presentation.id
  presentationName.value = presentation.name
  conversionFactor.value = presentation.conversionFactor
  presentationNotes.value = presentation.notes || ''
  presentationIsActive.value = presentation.isActive
}

const openDeactivatePresentation = async (presentation: InventoryItemPresentation) => {
  const result = await Swal.fire({
    title: 'Inactivar presentación',
    text: 'La presentación dejará de estar disponible para compras nuevas, pero su historial se conservará.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Sí, inactivar',
    cancelButtonText: 'Cancelar',
  })

  if (!result.isConfirmed) return

  try {
    const response = await deactivateInventoryItemPresentation(presentation.id)
    if (response.success) {
      success('Presentación inactivada')
      if (editingPresentationId.value === presentation.id) {
        resetPresentationForm()
      }
      if (item.value) {
        loadPresentations(item.value.id)
      }
    }
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo inactivar la presentación'))
  }
}

const closeModal = () => {
  emit('close')
}

// computed
const isEditingPresentation = computed(() => editingPresentationId.value.length > 0)

// watchers
watch(
  () => props.itemId,
  (id) => {
    if (id) {
      lotsPager.page.value = 1
      movementsPager.page.value = 1
      loadItem(id)
      loadPresentations(id)
      loadLots(id)
      loadMovements(id)
    } else {
      item.value = null
      lots.value = []
      movements.value = []
      lotsPagination.value = null
      movementsPagination.value = null
      presentations.value = []
      resetPresentationForm()
    }
  },
  { immediate: true },
)

watch([lotsPager.page, lotsPager.limit], () => {
  if (props.itemId) loadLots(props.itemId)
})

watch([movementsPager.page, movementsPager.limit], () => {
  if (props.itemId) loadMovements(props.itemId)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.isOpen"
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-item-detail-title"
    >
      <Transition enter-active-class="modal-enter" appear>
        <div class="modal-dialog modal-xl">
          <div class="modal-content">
            <div class="modal-body" v-if="item">
              <div id="inventory-item-detail-title" class="modal-head">
                <h2 class="modal-title">Detalle del producto</h2>
              </div>
              <div class="row gx-3">
                <div class="col-md-3">
                  <label class="form-label">Producto</label>
                  <input class="form-control" :value="item.name" disabled />
                </div>
                <div class="col-md-2 mt-3 mt-md-0">
                  <label class="form-label">SKU</label>
                  <input class="form-control" :value="item.sku || '-'" disabled />
                </div>
                <div class="col-md-2 mt-3 mt-md-0">
                  <label class="form-label">Unidad</label>
                  <input class="form-control" :value="item.unit || '-'" disabled />
                </div>
                <div class="col-md-2 mt-3 mt-md-0">
                  <label class="form-label">Precio venta</label>
                  <input
                    class="form-control"
                    :value="item.salePrice !== null ? `S/ ${Number(item.salePrice).toFixed(2)}` : '-'"
                    disabled
                  />
                </div>
                <div class="col-md-2 mt-3 mt-md-0">
                  <label class="form-label">Stock</label>
                  <input class="form-control" :value="String(item.totalAvailable ?? 0)" disabled />
                </div>
                <div class="col-md-2 mt-3 mt-md-0">
                  <label class="form-label">Stock mínimo</label>
                  <input class="form-control" :value="item.minStock ?? '-'" disabled />
                </div>
              </div>

              <div class="row gx-3">
                <div class="col-md-4 mt-3">
                  <label class="form-label">Próximo vencimiento</label>
                  <input class="form-control" :value="item.nextExpirationDate || '-'" disabled />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label">Lotes activos</label>
                  <input class="form-control" :value="String(item.activeLotCount ?? 0)" disabled />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label">Alertas</label>
                  <input
                    class="form-control"
                    :value="
                      item.isLowStock
                        ? 'Bajo stock'
                        : item.expiringLotCount
                          ? 'Lotes por vencer'
                          : 'Sin alertas'
                    "
                    disabled
                  />
                </div>
              </div>

              <div class="presentation-panel mt-4">
                <div class="card-head">
                  <div>
                    <h2 class="card-title">Presentaciones de compra</h2>
                    <p class="card-subtitle">
                      La unidad base del producto se mantiene como
                      <strong>{{ item.unit || 'unidad' }}</strong
                      >.
                    </p>
                  </div>
                </div>

                <div
                  v-if="
                    can('inventory.presentations.create') || can('inventory.presentations.update')
                  "
                  class="presentation-form mt-3"
                >
                  <div class="row gx-3">
                    <div class="col-md-4">
                      <label class="form-label">Presentación</label>
                      <input
                        v-model="presentationName"
                        type="text"
                        class="form-control"
                        placeholder="Caja, blister, frasco"
                      />
                    </div>
                    <div class="col-md-3 mt-3 mt-md-0">
                      <label class="form-label">Equivalencia</label>
                      <input
                        v-model.number="conversionFactor"
                        type="number"
                        min="1"
                        class="form-control"
                        :placeholder="`1 presentación = N ${item.unit || 'unidades'}`"
                      />
                    </div>
                    <div class="col-md-5 mt-3 mt-md-0">
                      <label class="form-label">Notas</label>
                      <input
                        v-model="presentationNotes"
                        type="text"
                        class="form-control"
                        placeholder="Opcional"
                      />
                    </div>
                  </div>

                  <div class="row gx-3 align-items-end">
                    <div class="col-md-4 mt-3">
                      <div class="form-check">
                        <input
                          id="presentationIsActive"
                          v-model="presentationIsActive"
                          class="form-check-input"
                          type="checkbox"
                        />
                        <label class="form-check-label" for="presentationIsActive">Activa</label>
                      </div>
                    </div>
                    <div class="col-md-8 mt-3 d-flex justify-content-md-end align-items-end gap-2">
                      <button
                        v-if="isEditingPresentation"
                        class="btn btn-out-dark-cd"
                        @click="resetPresentationForm"
                      >
                        Cancelar
                      </button>
                      <button
                        class="btn btn-primary-cd"
                        :disabled="presentationSubmitGuard.disabled"
                        @click="submitPresentation"
                      >
                        {{
                          isEditingPresentation ? 'Actualizar' : 'Guardar'
                        }}
                      </button>
                    </div>
                  </div>
                </div>

                <div class="table-responsive mt-3">
                  <table class="table table-sm table-bordered table-custom cd-data-table">
                    <thead class="table-light">
                      <tr>
                        <th>PRESENTACIÓN</th>
                        <th>EQUIVALENCIA</th>
                        <th>ESTADO</th>
                        <th>NOTAS</th>
                        <th
                          v-if="
                            can('inventory.presentations.update') ||
                            can('inventory.presentations.deactivate')
                          "
                          class="table-actions"
                        >
                          ACCIONES
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="loadingPresentations">
                        <td
                          :colspan="
                            can('inventory.presentations.update') ||
                            can('inventory.presentations.deactivate')
                              ? 5
                              : 4
                          "
                          class="text-center text-muted"
                        >
                          Cargando presentaciones...
                        </td>
                      </tr>
                      <tr v-for="presentation in presentations" :key="presentation.id">
                        <td>{{ presentation.name }}</td>
                        <td>
                          1 {{ presentation.name }} = {{ presentation.conversionFactor }}
                          {{ item.unit || 'unidades' }}
                        </td>
                        <td>
                          <span
                            :class="
                              getStatusBadgeClass(presentation.isActive ? 'active' : 'inactive')
                            "
                          >
                            {{ translateStatus(presentation.isActive ? 'active' : 'inactive') }}
                          </span>
                        </td>
                        <td>{{ presentation.notes || '-' }}</td>
                        <td
                          v-if="
                            can('inventory.presentations.update') ||
                            can('inventory.presentations.deactivate')
                          "
                          class="table-actions"
                        >
                          <button
                            v-if="can('inventory.presentations.update')"
                            class="btn btn-sm me-2 btn-out-secondary-cd"
                            title="Editar presentación"
                            aria-label="Editar presentación"
                            @click="openEditPresentation(presentation)"
                          >
                            <i class="las la-pen" aria-hidden="true"></i>
                          </button>
                          <button
                            v-if="
                              presentation.isActive && can('inventory.presentations.deactivate')
                            "
                            class="btn btn-sm btn-out-error-cd"
                            title="Desactivar presentación"
                            aria-label="Desactivar presentación"
                            @click="openDeactivatePresentation(presentation)"
                          >
                            <i class="las la-ban" aria-hidden="true"></i>
                          </button>
                        </td>
                      </tr>
                      <tr v-if="!loadingPresentations && presentations.length === 0">
                        <td
                          :colspan="
                            can('inventory.presentations.update') ||
                            can('inventory.presentations.deactivate')
                              ? 5
                              : 4
                          "
                          class="text-center text-muted"
                        >
                          Sin presentaciones registradas
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="presentation-panel mt-4">
                <div class="card-head">
                  <div>
                    <h2 class="card-title">Detalle por lotes</h2>
                    <p class="card-subtitle">Detalle de lotes registrados para el producto</p>
                  </div>
                </div>

                <div class="table-responsive mt-3">
                  <table class="table table-sm table-bordered table-custom cd-data-table">
                    <thead class="table-light">
                      <tr>
                        <th>LOTE</th>
                        <th>VENCE</th>
                        <th>INICIAL</th>
                        <th>DISPONIBLE</th>
                        <th>COSTO</th>
                        <th>ESTADO</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="lotsLoading">
                        <td colspan="6" class="text-center text-muted py-3">Cargando lotes...</td>
                      </tr>
                      <tr v-for="lot in lots" :key="lot.id">
                        <td>{{ lot.lotNumber }}</td>
                        <td>{{ lot.expirationDate || '-' }}</td>
                        <td>{{ lot.quantityInitial }}</td>
                        <td>{{ lot.quantityAvailable }}</td>
                        <td>
                          {{ lot.costPerUnit ? `S/ ${Number(lot.costPerUnit).toFixed(2)}` : '-' }}
                        </td>
                        <td>
                          <span v-if="lot.status" :class="getStatusBadgeClass(lot.status)">
                            {{ translateStatus(lot.status) }}
                          </span>
                          <span v-else>-</span>
                        </td>
                      </tr>
                      <tr v-if="!lotsLoading && lots.length === 0">
                        <td colspan="6" class="text-center text-muted">Sin lotes registrados</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <Pagination
                  v-if="lotsPagination"
                  class="mt-3"
                  :pagination="lotsPagination"
                  @prev="lotsPager.prevPage"
                  @next="() => lotsPager.nextPage(lotsPagination)"
                  @change-limit="lotsPager.changeLimit"
                />
              </div>

              <div class="presentation-panel mt-4">
                <div class="card-head">
                  <div>
                    <h2 class="card-title">Detalle de movimientos</h2>
                    <p class="card-subtitle">
                      Compras, ajustes y salidas de stock.
                    </p>
                  </div>
                </div>
                <div class="table-responsive mt-3">
                  <table class="table table-sm table-bordered table-custom cd-data-table">
                    <thead class="table-light">
                      <tr>
                        <th>FECHA</th>
                        <th>TIPO</th>
                        <th>LOTE</th>
                        <th>CANTIDAD</th>
                        <th>REGISTRADO POR</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="movementsLoading">
                        <td colspan="5" class="text-center text-muted py-3">Cargando movimientos...</td>
                      </tr>
                      <tr v-for="movement in movements" :key="movement.id">
                        <td>{{ movement.movementDate }}</td>
                        <td>{{ translateInventoryMovementType(movement.type) }}</td>
                        <td>{{ movement.inventoryLot?.lotNumber || '-' }}</td>
                        <td>{{ movement.quantity }}</td>
                        <td>
                          {{
                            movement.performedBy?.fullName || movement.performedBy?.username || '-'
                          }}
                        </td>
                      </tr>
                      <tr v-if="!movementsLoading && movements.length === 0">
                        <td colspan="5" class="text-center text-muted">
                          Sin movimientos registrados
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <Pagination
                  v-if="movementsPagination"
                  class="mt-3"
                  :pagination="movementsPagination"
                  @prev="movementsPager.prevPage"
                  @next="() => movementsPager.nextPage(movementsPagination)"
                  @change-limit="movementsPager.changeLimit"
                />
              </div>

              <div class="modal-actions">
                <button class="btn btn-out-dark-cd" @click="closeModal">
                  Cerrar
                </button>
              </div>
            </div>

            <div class="modal-body" v-else-if="loading">
              <div class="text-center text-muted py-4">Cargando detalle...</div>

              <div class="modal-actions">
                <button class="btn btn-out-dark-cd" @click="closeModal">
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<style scoped>
.presentation-panel {
  padding: 1rem;
  border: 1px solid var(--color-border-soft);
  background: color-mix(in srgb, var(--color-surface-muted) 80%, transparent);
}

.presentation-form {
  padding: 0.9rem;
  background: var(--color-surface);
  border: 1px solid var(--color-border-soft);
}

.table-custom th {
  white-space: nowrap;
}
</style>
