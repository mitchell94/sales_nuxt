<script setup lang="ts">
// imports
import type { InventoryItem, InventoryLot, InventoryOutputInput } from '~/types/inventory'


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

const { getInventoryLots } = useInventoryLots()
const { createInventoryMovement } = useInventoryMovements()

const { success, error, warning } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()

const submitGuard = useSubmitGuard({ idempotent: true })

// data
const lots = ref<InventoryLot[]>([])
const inventoryItemId = ref('')
const inventoryLotId = ref('')
const type = ref<'consumption' | 'loss' | 'adjustment_out'>('consumption')
const movementDate = ref(formatDate())
const quantity = ref<number>(1)
const reason = ref('')
const notes = ref('')

// functions
const shouldKeepIdempotencyKey = (caughtError: any) => {
  const status = caughtError?.response?.status
  const code = caughtError?.data?.code || caughtError?.response?._data?.code
  return !status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS'
}

// computed
const selectedLot = computed(
  () => lots.value.find((lot) => lot.id === inventoryLotId.value) ?? null,
)

const quantityValue = computed(() => Number(quantity.value))

const maxQuantity = computed(() => selectedLot.value?.quantityAvailable)

const isValidQuantity = computed(
  () =>
    Number.isInteger(quantityValue.value) &&
    quantityValue.value > 0 &&
    (!selectedLot.value ||
      quantityValue.value <= Number(selectedLot.value.quantityAvailable)),
)

const canSubmitMovement = computed(
  () =>
    Boolean(inventoryLotId.value) &&
    Boolean(movementDate.value) &&
    isValidQuantity.value &&
    Boolean(selectedLot.value) && quantityValue.value <= Number(selectedLot.value?.quantityAvailable),
)

const loadLots = async () => {
  const response = await getInventoryLots({
    inventoryItemId: inventoryItemId.value || null,
    onlyAvailable: 'true',
  })

  if (response.success) {
    lots.value = response.lots
  }
}

const resetForm = async () => {
  inventoryItemId.value = ''
  inventoryLotId.value = ''
  type.value = 'consumption'
  movementDate.value = formatDate()
  quantity.value = 1
  reason.value = ''
  notes.value = ''
  await loadLots()
}

const closeForm = async () => {
  await resetForm()
  emit('close')
}

const submitCreateMovement = async () => {
  await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
    if (!inventoryLotId.value) return warning('Lote es obligatorio')
    if (!movementDate.value) return warning('Fecha es obligatoria')
    if (!Number.isInteger(quantityValue.value) || quantityValue.value <= 0) {
      return warning('La cantidad debe ser un número entero mayor a 0')
    }
    if (!selectedLot.value) return warning('Selecciona un lote válido')
    if (quantityValue.value > Number(selectedLot.value.quantityAvailable)) {
      return warning(`La cantidad excede el stock disponible (${selectedLot.value.quantityAvailable})`)
    }
    const payload: InventoryOutputInput = {
      inventoryLotId: inventoryLotId.value,
      type: type.value,
      movementDate: movementDate.value,
      quantity: quantityValue.value,
      reason: reason.value || null,
      notes: notes.value || null,
    }

    try {
      const response = await createInventoryMovement(payload, { idempotencyKey })
      if (response.success) {
        await resetForm()
        success('Movimiento registrado')
        emit('saved')
      }
    } catch (caughtError) {
      if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
      error(getRequestErrorMessage(caughtError, 'No se pudo registrar el movimiento'))
    }
  })
}


// watchers
watch(inventoryItemId, () => {
  inventoryLotId.value = ''
  loadLots()
})

watch(type, async () => {
  const previousLotId = inventoryLotId.value
  await loadLots()

  if (previousLotId && lots.value.some((lot) => lot.id === previousLotId)) {
    inventoryLotId.value = previousLotId
  } else {
    inventoryLotId.value = ''
  }
})

// lifecycle
onMounted(() => {
  loadLots()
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
      aria-labelledby="inventory-movement-form-title"
    >
      <Transition enter-active-class="modal-enter" appear>
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-body">
              <div id="inventory-movement-form-title" class="modal-head">
                <h2 class="modal-title">Registrar movimiento de inventario</h2>
              </div>
              <div class="mt-0">
                <label class="form-label">Producto</label>
                <select v-model="inventoryItemId" class="form-select">
                  <option value="">Todos</option>
                  <option v-for="item in props.items" :key="item.id" :value="item.id">
                    {{ item.name }}{{ item.sku ? ` - ${item.sku}` : '' }}
                  </option>
                </select>
              </div>

              <div class="mt-3">
                <label class="form-label form-label-required">Lote</label>
                <select v-model="inventoryLotId" class="form-select">
                  <option value="">Seleccionar</option>
                  <option v-for="lot in lots" :key="lot.id" :value="lot.id">
                    {{ lot.lotNumber }} | {{ lot.inventoryItem.name }} | Stock {{ lot.quantityAvailable }}
                  </option>
                </select>
              </div>

              <div class="row gx-3">
                <div class="col-md-6 mt-3">
                  <label class="form-label">Tipo</label>
                  <select v-model="type" class="form-select">
                    <option value="consumption">Consumo</option>
                    <option value="loss">Merma</option>
                    <option value="adjustment_out">Ajuste negativo</option>
                  </select>
                </div>
                <div class="col-md-12 mt-3">
                  <label class="form-label form-label-required">Fecha</label>
                  <input v-model="movementDate" type="date" class="form-control" :max="formatDate()" />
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
                    :max="maxQuantity"
                    class="form-control"
                    :class="{ 'is-invalid': inventoryLotId && !isValidQuantity }"
                  />
                  <div v-if="selectedLot" class="form-text">
                    Disponible: {{ selectedLot.quantityAvailable }}
                  </div>
                  <div v-if="inventoryLotId && !isValidQuantity" class="invalid-feedback">
                    Ingresa una cantidad entera{{ maxQuantity !== undefined ? ` entre 1 y ${maxQuantity}` : '' }}.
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
                  :disabled="!canSubmitMovement || submitGuard.disabled"
                  @click="submitCreateMovement"
                >
                  <span class="las la-exchange-alt me-1" aria-hidden="true"></span>Registrar movimiento
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>
