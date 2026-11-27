<script setup lang="ts">
// imports
import type { ChargeLineUI } from '~/types/charge'
import type { InventoryItem, InventoryLot } from '~/types/inventory'
import type { FiscalAffectationType } from '~/composables/useFiscalTax'

// props & emits
const props = defineProps<{
  inventoryItems: InventoryItem[]
  inventoryLots: InventoryLot[]
  affectationTypes: FiscalAffectationType[]
  emitterDefaultAffectationTypeId: string | null
  isElectronicDocument: boolean
  loadingInventory: boolean
  lineTotal: (line: ChargeLineUI) => number
  totalAmount: number
}>()

const lines = defineModel<ChargeLineUI[]>('lines', { required: true })

// composables
const { formatDate } = useDate()

// data
const lineKeys = new WeakMap<object, number>()
let nextLineKey = 0

// functions
const formatLotExpirationDate = (expirationDate: string | null) =>
  expirationDate ? `vence ${formatDate(expirationDate, 'DD/MM/YYYY')}` : 'sin vencimiento'

const getChargeLineKey = (line: ChargeLineUI) => {
  const currentKey = lineKeys.get(line)
  if (currentKey !== undefined) return currentKey

  const nextKey = nextLineKey++
  lineKeys.set(line, nextKey)
  return nextKey
}

const getDefaultAffectationTypeId = (line: ChargeLineUI) => {
  if (line.lineType === 'inventory_product' && line.inventoryItemId) {
    return props.inventoryItems.find((item) => item.id === line.inventoryItemId)?.defaultAffectationTypeId || props.emitterDefaultAffectationTypeId
  }
  return props.emitterDefaultAffectationTypeId
}

const getSelectedAffectationTypeId = (line: ChargeLineUI) =>
  line.affectationTypeId || getDefaultAffectationTypeId(line) || ''

const selectAffectationType = (line: ChargeLineUI, event: Event) => {
  const selectedId = (event.target as HTMLSelectElement).value || null
  const defaultId = getDefaultAffectationTypeId(line)
  line.affectationTypeId = selectedId && selectedId === String(defaultId) ? null : selectedId
}

const addLine = () =>
  lines.value.push({
    lineType: 'inventory_product',
    inventoryItemId: '',
    quantity: 1,
    unitPriceAmount: 0,
    discountAmount: 0,
    affectationTypeId: null,
  })

const removeLine = (index: number) => {
  if (lines.value.length > 1) lines.value.splice(index, 1)
}

const selectInventoryItem = (line: ChargeLineUI) => {
  const item = props.inventoryItems.find((entry) => entry.id === line.inventoryItemId)
  line.inventoryLotId = ''
  line.unit = item?.unit || ''
  line.concept = item?.name || ''
  line.unitPriceAmount = 0
  line.affectationTypeId = null
}

const lineLots = (line: ChargeLineUI) =>
  props.inventoryLots.filter((lot) => lot.inventoryItemId === line.inventoryItemId)

const selectInventoryLot = (line: ChargeLineUI) => {
  const item = props.inventoryItems.find((entry) => entry.id === line.inventoryItemId)
  line.unitPriceAmount = item?.salePrice !== null && item?.salePrice !== undefined ? Number(item.salePrice) : 0
  line.concept = item?.name || line.concept || ''
}

</script>

<template>
  <div>
    <div class="card-head">
      <div>
        <h2 class="card-title">Detalle de venta</h2>
        <p class="card-subtitle">Agrega los productos de esta venta. Las cantidades se descuentan del inventario al confirmar.</p>
      </div>
      <button type="button" class="btn btn-sm btn-out-secondary-cd" @click="addLine">
        <span class="las la-plus me-1" aria-hidden="true"></span>
        Agregar línea
      </button>
    </div>

    <div class="alert alert-info small mb-3">
      <strong>Cómo se mostrará:</strong> cada línea se guarda como un concepto independiente del comprobante.
      La cantidad, el precio y el descuento determinan el total de esa línea. Los productos además registran el lote y descuentan inventario.
    </div>

    <div v-for="(line, index) in lines" :key="getChargeLineKey(line)" class="charge-line border rounded p-3 mb-3">
      <div class="charge-line-header d-flex justify-content-between align-items-start gap-2 mb-3">
        <div>
          <div class="fw-semibold">Producto {{ index + 1 }}</div>
        </div>
        <button
          type="button"
          class="btn btn-sm btn-out-error-cd"
          :disabled="lines.length === 1"
          :aria-label="`Eliminar línea ${index + 1}`"
          :title="`Eliminar línea ${index + 1}`"
          @click="removeLine(index)"
        >
          <i class="las la-trash" aria-hidden="true"></i>
        </button>
      </div>
      <div class="row gx-3 align-items-end">
        <div :class="isElectronicDocument ? 'col-12 col-md-6 mt-3 mt-md-0' : 'col-12 col-md-9 mt-3 mt-md-0'">
          <label class="form-label form-label-required">Producto</label>
          <select v-model="line.inventoryItemId" class="form-select" :disabled="loadingInventory" @change="selectInventoryItem(line)">
            <option value="">{{ loadingInventory ? 'Cargando productos...' : 'Selecciona un producto' }}</option>
            <option v-for="item in inventoryItems" :key="item.id" :value="item.id">
              {{ item.name }}{{ item.sku ? ` · ${item.sku}` : '' }}
            </option>
          </select>
        </div>
        <div v-if="isElectronicDocument" class="col-12 col-md-3 mt-3 mt-md-0">
          <label class="form-label">Afectación fiscal</label>
          <select
            :value="getSelectedAffectationTypeId(line)"
            class="form-select"
            @change="selectAffectationType(line, $event)"
          >
            <option v-for="affectation in affectationTypes" :key="affectation.id" :value="String(affectation.id)">
              {{ affectation.code }} · {{ affectation.name }}
            </option>
          </select>
        </div>
      </div>
      <div class="row gx-3 align-items-end">
        <div class="col-12 col-md-3 mt-3">
          <label class="form-label form-label-required">Lote / disponibilidad</label>
          <select v-model="line.inventoryLotId" class="form-select" :disabled="!line.inventoryItemId || loadingInventory" @change="selectInventoryLot(line)">
            <option value="">Selecciona un lote</option>
            <option v-for="lot in lineLots(line)" :key="lot.id" :value="lot.id">
              {{ lot.lotNumber }} · disp. {{ lot.quantityAvailable }} · {{ formatLotExpirationDate(lot.expirationDate) }}
            </option>
          </select>
        </div>
        <div class="col-12 col-sm-6 col-md-2 mt-3">
          <label class="form-label form-label-required">Cantidad</label>
          <input v-model.number="line.quantity" type="number" min="0.01" step="0.01" class="form-control" />
        </div>
        <div class="col-12 col-sm-6 col-md-2 mt-3">
          <label class="form-label form-label-required">Precio unitario final</label>
          <input v-model.number="line.unitPriceAmount" type="number" min="0.01" step="0.01" class="form-control" />
        </div>
        <div class="col-12 col-sm-6 col-md-2 mt-3">
          <label class="form-label">Descuento</label>
          <input v-model.number="line.discountAmount" type="number" min="0" step="0.01" class="form-control" />
        </div>
        <div class="col-12 col-sm-6 col-md-3 mt-3">
          <label class="form-label">Total de línea</label>
          <div class="form-control bg-light fw-semibold">S/ {{ props.lineTotal(line).toFixed(2) }}</div>
        </div>
      </div>
    </div>

    <div class="text-end fw-semibold">Total: S/ {{ totalAmount.toFixed(2) }}</div>
  </div>
</template>

<style scoped>
.charge-line {
  background: var(--color-surface);
}

.charge-line-header {
  border-bottom: 1px solid var(--color-border);
  padding-bottom: 0.75rem;
}
</style>
