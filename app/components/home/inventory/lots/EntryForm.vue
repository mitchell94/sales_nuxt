<script setup lang="ts">
// imports
import type { InventoryEntryInput, InventoryItem } from '~/types/inventory'
import type { Branch } from '~/types/branch'

// props & emits
const props = defineProps<{
  isOpen: boolean
  items: InventoryItem[]
}>()

const emit = defineEmits<{
  close: []
  saved: []
}>()

// composables
const { formatDate } = useDate()

const { createInventoryEntry } = useInventoryLots()
const { listBranches } = useBranches()

const { success, error, warning } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()

const submitGuard = useSubmitGuard({ idempotent: true })

// data
const inventoryItemId = ref('')
const lotNumber = ref('')
const movementDate = ref(formatDate())
const quantity = ref<number>(1)
const expirationDate = ref('')
const receivedAt = ref(formatDate())
const costPerUnit = ref<number | null>(null)
const type = ref<'manual_entry' | 'adjustment_in'>('manual_entry')
const reason = ref('')
const notes = ref('')
const branches = ref<Branch[]>([])
const branchId = ref('')
const warehouseId = ref('')
const selectedBranch = computed(() => branches.value.find((branch) => branch.id === branchId.value) || null)
const selectedWarehouses = computed(() => selectedBranch.value?.warehouses.filter((warehouse) => warehouse.isActive) || [])

// functions
const shouldKeepIdempotencyKey = (caughtError: any) => {
  const status = caughtError?.response?.status
  const code = caughtError?.data?.code || caughtError?.response?._data?.code
  return !status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS'
}

// computed
const quantityValue = computed(() => Number(quantity.value))
const costValue = computed(() => (costPerUnit.value === null ? null : Number(costPerUnit.value)))
const isValidQuantity = computed(
  () => Number.isInteger(quantityValue.value) && quantityValue.value > 0,
)
const isValidCost = computed(
  () => costValue.value === null || (Number.isFinite(costValue.value) && costValue.value >= 0),
)
const canSubmitEntry = computed(
  () =>
    Boolean(inventoryItemId.value) &&
    Boolean(warehouseId.value) &&
    Boolean(lotNumber.value.trim()) &&
    Boolean(movementDate.value) &&
    isValidQuantity.value &&
    isValidCost.value,
)

const resetForm = () => {
  inventoryItemId.value = ''
  lotNumber.value = ''
  movementDate.value = formatDate()
  quantity.value = 1
  expirationDate.value = ''
  receivedAt.value = formatDate()
  costPerUnit.value = null
  type.value = 'manual_entry'
  reason.value = ''
  notes.value = ''
}

const closeForm = () => {
  resetForm()
  emit('close')
}

const submitCreateEntry = async () => {
  await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
    if (!inventoryItemId.value) return warning('Producto es obligatorio')
    if (!lotNumber.value.trim()) return warning('Lote es obligatorio')
    if (!movementDate.value) return warning('Fecha es obligatoria')
    if (!Number.isInteger(quantityValue.value) || quantityValue.value <= 0) {
      return warning('La cantidad debe ser un número entero mayor a 0')
    }
    if (!isValidCost.value) return warning('El costo unitario no puede ser negativo')

    const payload: InventoryEntryInput = {
      inventoryItemId: inventoryItemId.value,
      warehouseId: warehouseId.value,
      lotNumber: lotNumber.value.trim(),
      movementDate: movementDate.value,
      quantity: quantityValue.value,
      expirationDate: expirationDate.value || null,
      receivedAt: receivedAt.value || null,
      costPerUnit: costPerUnit.value,
      type: type.value,
      reason: reason.value || null,
      notes: notes.value || null,
    }

    try {
      const response = await createInventoryEntry(payload, { idempotencyKey })
      if (response.success) {
        resetForm()
        success('Entrada registrada')
        emit('saved')
      }
    } catch (caughtError) {
      if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
      error(getRequestErrorMessage(caughtError, 'No se pudo registrar la entrada'))
    }
  })
}

watch(branchId, () => { warehouseId.value = selectedWarehouses.value[0]?.id || '' })
watch(() => props.isOpen, async (isOpen) => {
  if (!isOpen) return
  try {
    branches.value = await listBranches()
    branchId.value = branches.value[0]?.id || ''
    warehouseId.value = selectedWarehouses.value[0]?.id || ''
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudieron cargar sucursales y almacenes'))
  }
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
      aria-labelledby="inventory-entry-form-title"
    >
      <Transition enter-active-class="modal-enter" appear>
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-body">
              <div id="inventory-entry-form-title" class="modal-head">
                <h2 class="modal-title">Registrar entrada</h2>
              </div>
              <div class="mt-0">
                <label class="form-label form-label-required">Producto</label>
                <select v-model="inventoryItemId" class="form-select">
                  <option value="">Seleccionar</option>
                  <option v-for="item in props.items" :key="item.id" :value="item.id">
                    {{ item.name }}{{ item.sku ? ` - ${item.sku}` : '' }}
                  </option>
                </select>
              </div>
              <div class="row gx-3 mt-1"><div class="col-md-6 mt-3"><label class="form-label form-label-required">Sucursal</label><select v-model="branchId" class="form-select" required><option value="" disabled>Selecciona una sucursal</option><option v-for="branch in branches" :key="branch.id" :value="branch.id">{{ branch.name }}</option></select></div><div class="col-md-6 mt-3"><label class="form-label form-label-required">Almacén</label><select v-model="warehouseId" class="form-select" required><option value="" disabled>Selecciona un almacén</option><option v-for="warehouse in selectedWarehouses" :key="warehouse.id" :value="warehouse.id">{{ warehouse.name }}</option></select></div></div>

              <div class="row gx-3">
                <div class="col-md-6 mt-3">
                  <label class="form-label form-label-required">Lote</label>
                  <input v-model="lotNumber" type="text" class="form-control" />
                </div>
                <div class="col-md-6 mt-3">
                  <label class="form-label">Tipo</label>
                  <select v-model="type" class="form-select">
                    <option value="manual_entry">Entrada manual</option>
                    <option value="adjustment_in">Ajuste positivo</option>
                  </select>
                </div>
              </div>

              <div class="row gx-3">
                <div class="col-md-4 mt-3">
                  <label class="form-label form-label-required">Fecha movimiento</label>
                  <input v-model="movementDate" type="date" class="form-control" :max="formatDate()" />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label">Recepción</label>
                  <input v-model="receivedAt" type="date" class="form-control" :max="formatDate()" />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label">Vencimiento</label>
                  <input v-model="expirationDate" type="date" class="form-control" />
                </div>
              </div>

              <div class="row gx-3">
                <div class="col-md-6 mt-3">
                  <label class="form-label form-label-required">Cantidad</label>
                  <input
                    v-model.number="quantity"
                    type="number"
                    min="1"
                    step="1"
                    class="form-control"
                    :class="{ 'is-invalid': !isValidQuantity }"
                  />
                  <div v-if="!isValidQuantity" class="invalid-feedback">
                    Ingresa una cantidad entera mayor a 0.
                  </div>
                </div>
                <div class="col-md-6 mt-3">
                  <label class="form-label">Costo unitario</label>
                  <input
                    v-model.number="costPerUnit"
                    type="number"
                    min="0"
                    step="0.01"
                    class="form-control"
                    :class="{ 'is-invalid': !isValidCost }"
                  />
                  <div v-if="!isValidCost" class="invalid-feedback">
                    El costo unitario no puede ser negativo.
                  </div>
                </div>
              </div>

              <div class="mt-3">
                <label class="form-label">Motivo</label>
                <input v-model="reason" type="text" class="form-control" />
              </div>

              <div class="mt-3">
                <label class="form-label">Notas</label>
                <textarea v-model="notes" class="form-control" rows="2"></textarea>
              </div>

              <div class="modal-actions">
                <button class="btn btn-out-dark-cd" @click="closeForm">Cancelar</button>
                <button
                  class="btn btn-primary-cd"
                  :disabled="!canSubmitEntry || submitGuard.disabled"
                  @click="submitCreateEntry"
                >
                  Registrar entrada
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>
