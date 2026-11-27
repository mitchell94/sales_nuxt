<script setup lang="ts">
// imports
import type { InventoryItem, InventoryItemUpsertInput } from '~/types/inventory'
import type { FiscalAffectationType } from '~/composables/useFiscalTax'

// props & emits
const props = defineProps<{
  isOpen: boolean
  item: InventoryItem | null
}>()

const emit = defineEmits<{
  close: []
  saved: []
}>()


// composables
const { createInventoryItem, updateInventoryItem } = useInventoryItems()
const { getFiscalTaxConfiguration } = useFiscalTax()

const { success, info, error, warning } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()

const submitGuard = useSubmitGuard()

// data
const itemId = ref('')
const name = ref('')
const description = ref('')
const unit = ref('unidad')
const salePrice = ref<number | null>(null)
const sku = ref('')
const minStock = ref<number | null>(null)
const alertDaysBeforeExpiration = ref<number | null>(null)
const trackByLot = ref(true)
const isActive = ref(true)
const affectationTypes = ref<FiscalAffectationType[]>([])
const defaultAffectationTypeId = ref<string | null>(null)

const getPayload = (): InventoryItemUpsertInput => ({
  name: name.value,
  description: description.value || null,
  unit: unit.value || null,
  salePrice: salePrice.value,
  sku: sku.value || null,
  minStock: minStock.value,
  alertDaysBeforeExpiration: alertDaysBeforeExpiration.value,
  trackByLot: trackByLot.value,
  isActive: isActive.value,
  defaultAffectationTypeId: defaultAffectationTypeId.value,
})

// functions
const resetForm = () => {
  itemId.value = ''
  name.value = ''
  description.value = ''
  unit.value = 'unidad'
  salePrice.value = null
  sku.value = ''
  minStock.value = null
  alertDaysBeforeExpiration.value = null
  trackByLot.value = true
  isActive.value = true
  defaultAffectationTypeId.value = null
}

const closeForm = () => {
  resetForm()
  emit('close')
}

const validateForm = () => {
  if (!name.value.trim()) return 'Nombre es obligatorio'
  if (salePrice.value === null || salePrice.value <= 0) return 'Precio de venta debe ser mayor a 0'
  if (minStock.value !== null && minStock.value < 0) return 'Stock mínimo no puede ser negativo'
  if (alertDaysBeforeExpiration.value !== null && alertDaysBeforeExpiration.value < 0) {
    return 'Días de alerta no puede ser negativo'
  }

  return null
}

const loadFiscalAffectationTypes = async () => {
  try {
    const response = await getFiscalTaxConfiguration()
    if (response.success) affectationTypes.value = response.affectationTypes || []
  } catch {
    affectationTypes.value = []
  }
}

const submitCreateItem = async () => {
  await submitGuard.submit(async () => {
    const formError = validateForm()
    if (formError) return warning(formError)

    try {
      const response = await createInventoryItem(getPayload())
      if (response.success) {
        resetForm()
        success('Producto registrado')
        emit('saved')
      }
    } catch (caughtError) {
      error(getRequestErrorMessage(caughtError, 'No se pudo registrar el producto'))
    }
  })
}

const submitUpdateItem = async () => {
  await submitGuard.submit(async () => {
    const formError = validateForm()
    if (formError) return warning(formError)

    try {
      const response = await updateInventoryItem(itemId.value, getPayload())
      if (response.success) {
        resetForm()
        info('Producto actualizado')
        emit('saved')
      }
    } catch (caughtError) {
      error(getRequestErrorMessage(caughtError, 'No se pudo actualizar el producto'))
    }
  })
}


// computed
const isEditing = computed(() => Boolean(props.item?.id))

// watchers
watch(
  () => [props.isOpen, props.item] as const,
  ([isOpen, newValue]) => {
    if (!isOpen) return

    itemId.value = newValue?.id ?? ''
    name.value = newValue?.name ?? ''
    description.value = newValue?.description ?? ''
    unit.value = newValue?.unit ?? ''
    salePrice.value = newValue?.salePrice ?? null
    sku.value = newValue?.sku ?? ''
    minStock.value = newValue?.minStock ?? null
    alertDaysBeforeExpiration.value = newValue?.alertDaysBeforeExpiration ?? null
    trackByLot.value = newValue?.trackByLot ?? true
    isActive.value = newValue?.isActive ?? true
    defaultAffectationTypeId.value = newValue?.defaultAffectationTypeId ?? null
  },
  { immediate: true },
)

// lifecycle
onMounted(loadFiscalAffectationTypes)

</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.isOpen"
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-item-form-title"
    >
      <Transition enter-active-class="modal-enter" appear>
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-body">
              <div id="inventory-item-form-title" class="modal-head">
                <h2 class="modal-title">{{ isEditing ? 'Actualizar producto' : 'Registrar producto' }}</h2>
              </div>
              <div class="row gx-3">
                <div class="col-md-8">
                  <label class="form-label form-label-required">Nombre</label>
                  <input v-model="name" type="text" class="form-control" />
                </div>
                <div class="col-md-4 mt-3 mt-md-0">
                  <label class="form-label">SKU</label>
                  <input v-model="sku" type="text" class="form-control" />
                </div>
              </div>

              <div class="row gx-3">
                <div class="col-md-8 mt-3">
                  <label class="form-label">Afectación fiscal predeterminada</label>
                  <select v-model="defaultAffectationTypeId" class="form-select">
                    <option :value="null">Usar afectación del emisor</option>
                    <option v-for="affectation in affectationTypes" :key="affectation.id" :value="String(affectation.id)">
                      {{ affectation.code }} · {{ affectation.name }}
                    </option>
                  </select>
                  <div class="form-text">Se aplicará cuando la venta no defina una afectación para el ítem.</div>
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label form-label-required">Precio de venta unitario</label>
                  <input v-model.number="salePrice" type="number" min="0.01" step="0.01" class="form-control" />
                  <div class="form-text">Precio final por unidad, incluidos los impuestos.</div>
                </div>
              </div>

              <div class="mt-3">
                <label class="form-label">Descripción</label>
                <textarea v-model="description" class="form-control" rows="3"></textarea>
              </div>

              <div class="row gx-3">
                <div class="col-md-4 mt-3">
                  <label class="form-label">Unidad</label>
                  <input v-model="unit" type="text" class="form-control" />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label">Stock mínimo</label>
                  <input v-model.number="minStock" type="number" min="0" class="form-control" />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label">Días antes del vencimiento</label>
                  <input v-model.number="alertDaysBeforeExpiration" type="number" min="0" class="form-control" />
                </div>
              </div>

              <div class="row gx-3">
                <div class="col-md-6 mt-3">
                  <div class="form-check">
                    <input id="trackByLot" v-model="trackByLot" class="form-check-input" type="checkbox" />
                    <label class="form-check-label" for="trackByLot">Trazabilidad por lote</label>
                  </div>
                </div>
                <div class="col-md-6 mt-3">
                  <div class="form-check">
                    <input id="isActive" v-model="isActive" class="form-check-input" type="checkbox" />
                    <label class="form-check-label" for="isActive">Activo para uso</label>
                  </div>
                </div>
              </div>

              <div class="modal-actions">
                <button class="btn btn-out-dark-cd" @click="closeForm">Cancelar</button>
                <button
                  class="btn btn-primary-cd"
                  :disabled="submitGuard.disabled"
                  @click="isEditing ? submitUpdateItem() : submitCreateItem()"
                >
                  {{ isEditing ? 'Actualizar' : 'Guardar' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>
