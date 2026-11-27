<script setup lang="ts">
// imports
import type {
  InventoryItem,
  InventoryItemPresentation,
  Purchase,
  PurchaseDraftItem,
  PurchaseInput,
  PurchaseItemInput,
  Supplier,
} from '~/types/inventory'
import type { Branch } from '~/types/branch'

// props & emits
const props = defineProps<{
  isOpen: boolean
  purchase: Purchase | null
  items: InventoryItem[]
  suppliers: Supplier[]
}>()

const emit = defineEmits<{
  close: []
  saved: []
}>()

const itemPresentations = ref<Record<string, InventoryItemPresentation[]>>({})
// composables
const { formatDate } = useDate()

const { getInventoryItemPresentations, createPurchase, updateDraftPurchase } =
  useInventoryPurchases()
const { listBranches } = useBranches()

const { success, error, warning, info } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()

const submitGuard = useSubmitGuard({ idempotent: true })

// data
const purchaseId = ref('')
const supplierId = ref('')
const documentType = ref('')
const documentNumber = ref('')
const purchaseDate = ref(formatDate())
const receivedAt = ref(formatDate())
const status = ref<'draft' | 'received'>('received')
const notes = ref('')
const branches = ref<Branch[]>([])
const branchId = ref('')
const warehouseId = ref('')
const selectedBranch = computed(() => branches.value.find((branch) => branch.id === branchId.value) || null)
const selectedWarehouses = computed(() => selectedBranch.value?.warehouses.filter((warehouse) => warehouse.isActive) || [])

const purchaseItems = ref<PurchaseDraftItem[]>([
  {
    inventoryItemId: '',
    purchasePresentationId: '',
    lotNumber: '',
    expirationDate: '',
    quantity: 1,
    costPerUnit: null,
    purchaseQuantity: 1,
    purchaseUnitCost: null,
    notes: '',
  },
])
const purchaseItemKeys = new WeakMap<object, number>()
let nextPurchaseItemKey = 0

// functions
const shouldKeepIdempotencyKey = (caughtError: any) => {
  const status = caughtError?.response?.status
  const code = caughtError?.data?.code || caughtError?.response?._data?.code
  return !status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS'
}

const getPurchaseItemKey = (item: PurchaseDraftItem) => {
  const currentKey = purchaseItemKeys.get(item)
  if (currentKey !== undefined) return currentKey

  const nextKey = nextPurchaseItemKey++
  purchaseItemKeys.set(item, nextKey)
  return nextKey
}

const createEmptyPurchaseItem = (): PurchaseDraftItem => ({
  inventoryItemId: '',
  purchasePresentationId: '',
  lotNumber: '',
  expirationDate: '',
  quantity: 1,
  costPerUnit: null,
  purchaseQuantity: 1,
  purchaseUnitCost: null,
  notes: '',
})

const resetForm = () => {
  purchaseId.value = ''
  supplierId.value = ''
  documentType.value = ''
  documentNumber.value = ''
  purchaseDate.value = formatDate()
  receivedAt.value = formatDate()
  status.value = 'received'
  notes.value = ''
  purchaseItems.value = [createEmptyPurchaseItem()]
}

const closeForm = () => {
  resetForm()
  emit('close')
}

const addPurchaseItem = () => {
  purchaseItems.value.push(createEmptyPurchaseItem())
}

const removeDraftPurchaseItem = (index: number) => {
  if (purchaseItems.value.length === 1) return
  purchaseItems.value.splice(index, 1)
}

const getItemById = (inventoryItemId: string) =>
  props.items.find((inventoryItem) => inventoryItem.id === inventoryItemId) ?? null

const getPresentationsForItem = (inventoryItemId: string) =>
  itemPresentations.value[inventoryItemId] ?? []

const getSelectedPresentation = (draftItem: PurchaseDraftItem) =>
  getPresentationsForItem(draftItem.inventoryItemId).find(
    (presentation) => presentation.id === draftItem.purchasePresentationId,
  ) ?? null

const getConversionFactor = (draftItem: PurchaseDraftItem) =>
  getSelectedPresentation(draftItem)?.conversionFactor ?? 1

const syncDraftItemDerivedValues = (draftItem: PurchaseDraftItem) => {
  const conversionFactor = getConversionFactor(draftItem)
  const purchaseQuantityValue = Number(draftItem.purchaseQuantity || 0)
  const purchaseUnitCostValue =
    draftItem.purchaseUnitCost === null ? null : Number(draftItem.purchaseUnitCost || 0)

  draftItem.quantity = Math.max(1, purchaseQuantityValue * conversionFactor)
  draftItem.costPerUnit =
    purchaseUnitCostValue !== null && conversionFactor > 0
      ? Number((purchaseUnitCostValue / conversionFactor).toFixed(2))
      : null
}

const getDraftPurchaseUnitCost = (item: Purchase['purchaseItems'][number]) => {
  if (item.purchaseUnitCost) {
    return Number(item.purchaseUnitCost)
  }

  const inventoryUnitCost = item.inventoryUnitCost ?? item.costPerUnit
  if (!inventoryUnitCost) {
    return null
  }

  const conversionFactor = item.conversionFactor ?? 1
  return Number((Number(inventoryUnitCost) * conversionFactor).toFixed(2))
}

const loadPresentationsForItem = async (inventoryItemId: string) => {
  if (!inventoryItemId || itemPresentations.value[inventoryItemId]) return

  try {
    const response = await getInventoryItemPresentations(inventoryItemId)
    if (response.success) {
      itemPresentations.value = {
        ...itemPresentations.value,
        [inventoryItemId]: response.presentations,
      }
    }
  } catch {
    itemPresentations.value = {
      ...itemPresentations.value,
      [inventoryItemId]: [],
    }
  }
}

const handleItemSelection = async (draftItem: PurchaseDraftItem) => {
  draftItem.purchasePresentationId = ''
  const inventoryItem = getItemById(draftItem.inventoryItemId)

  if (!inventoryItem) {
    draftItem.quantity = Math.max(1, draftItem.purchaseQuantity || 1)
    draftItem.costPerUnit = draftItem.purchaseUnitCost
    return
  }

  await loadPresentationsForItem(inventoryItem.id)
  syncDraftItemDerivedValues(draftItem)
}

const buildItemsPayload = () =>
  purchaseItems.value.map<PurchaseItemInput>((item) => ({
    inventoryItemId: item.inventoryItemId,
    purchasePresentationId: item.purchasePresentationId || null,
    lotNumber: item.lotNumber.trim(),
    expirationDate: item.expirationDate || null,
    quantity: item.quantity,
    purchaseQuantity: item.purchaseQuantity,
    costPerUnit: item.costPerUnit,
    purchaseUnitCost: item.purchaseUnitCost,
    notes: item.notes || null,
  }))

const validatePurchaseForm = () => {
  if (!supplierId.value) return 'Proveedor es obligatorio'
  if (!documentType.value) return 'Tipo de documento es obligatorio'
  if (!documentNumber.value) return 'Número de documento es obligatorio'
  if (!purchaseDate.value) return 'Fecha de compra es obligatoria'

  for (const [index, item] of purchaseItems.value.entries()) {
    if (!item.inventoryItemId) return `Producto es obligatorio en el item ${index + 1}`
    if (!item.lotNumber.trim()) return `Lote es obligatorio en el item ${index + 1}`
    if (!item.purchaseQuantity || item.purchaseQuantity <= 0) {
      return `Cantidad de compra inválida en el item ${index + 1}`
    }
  }

  return null
}

const submitCreatePurchase = async () => {
  await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
    const formError = validatePurchaseForm()
    if (formError) return warning(formError)

    try {
      const payload: PurchaseInput = {
        warehouseId: warehouseId.value,
        supplierId: supplierId.value,
        documentType: documentType.value || null,
        documentNumber: documentNumber.value || null,
        purchaseDate: purchaseDate.value,
        receivedAt: status.value === 'received' ? receivedAt.value || null : null,
        status: status.value,
        notes: notes.value || null,
        items: buildItemsPayload(),
      }

      const response = await createPurchase(payload, { idempotencyKey })
      if (response.success) {
        resetForm()
        success('Compra registrada')
        emit('saved')
      }
    } catch (caughtError) {
      if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
      error(getRequestErrorMessage(caughtError, 'No se pudo registrar la compra'))
    }
  })
}

const submitUpdatePurchase = async () => {
  await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
    const formError = validatePurchaseForm()
    if (formError) return warning(formError)

    try {
      const response = await updateDraftPurchase(
        purchaseId.value,
        {
          supplierId: supplierId.value,
          documentType: documentType.value || null,
          documentNumber: documentNumber.value || null,
          purchaseDate: purchaseDate.value,
          notes: notes.value || null,
          items: buildItemsPayload(),
        },
        {
          idempotencyKey,
        },
      )

      if (response.success) {
        resetForm()
        info('Compra borrador actualizada')
        emit('saved')
      }
    } catch (caughtError) {
      if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
      error(getRequestErrorMessage(caughtError, 'No se pudo actualizar la compra'))
    }
  })
}

watch(branchId, () => {
  warehouseId.value = selectedWarehouses.value[0]?.id || ''
})

// computed
const totalQuantity = computed(() =>
  purchaseItems.value.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
)

const documentNumberPlaceholder = computed(() => {
  if (documentType.value === 'invoice') return 'F001 - 00001'
  if (documentType.value === 'receipt') return 'B001 - 00001'
  if (documentType.value === '') return ''
  return ''
})

const isEditing = computed(() => Boolean(props.purchase?.id))

// watchers
watch(
  () => [props.isOpen, props.purchase] as const,
  async ([isOpen, newValue]) => {
    if (!isOpen) return
    if (!newValue) {
      try {
        branches.value = await listBranches()
        branchId.value = branches.value[0]?.id || ''
        warehouseId.value = selectedWarehouses.value[0]?.id || ''
      } catch (caughtError) {
        error(getRequestErrorMessage(caughtError, 'No se pudieron cargar sucursales y almacenes'))
      }
    }

    purchaseId.value = newValue?.id ?? ''
    supplierId.value = newValue?.supplierId ?? ''
    documentType.value = newValue?.documentType ?? ''
    documentNumber.value = newValue?.documentNumber ?? ''
    purchaseDate.value = newValue?.purchaseDate ?? formatDate()
    receivedAt.value = formatDate()
    status.value = newValue?.status === 'draft' ? 'draft' : 'received'
    notes.value = newValue?.notes ?? ''

    if (!newValue) {
      purchaseItems.value = [createEmptyPurchaseItem()]
      return
    }

    purchaseItems.value = newValue.purchaseItems.map((item) => ({
      inventoryItemId: item.inventoryItemId,
      purchasePresentationId: item.purchasePresentationId || '',
      lotNumber: item.lotNumber,
      expirationDate: item.expirationDate || '',
      quantity: item.inventoryQuantity || item.quantity,
      costPerUnit: item.inventoryUnitCost
        ? Number(item.inventoryUnitCost)
        : item.costPerUnit
          ? Number(item.costPerUnit)
          : null,
      purchaseQuantity: item.purchaseQuantity || item.inventoryQuantity || item.quantity,
      purchaseUnitCost: getDraftPurchaseUnitCost(item),
      notes: item.notes || '',
    }))

    await Promise.all(
      newValue.purchaseItems.map(async (purchaseItem) => {
        if (purchaseItem.inventoryItemId) {
          await loadPresentationsForItem(purchaseItem.inventoryItemId)
        }
      }),
    )

    purchaseItems.value.forEach((draftItem) => syncDraftItemDerivedValues(draftItem))
  },
  { immediate: true },
)
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.isOpen"
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inventory-purchase-form-title"
    >
      <Transition enter-active-class="modal-enter" appear>
        <div class="modal-dialog modal-xl">
          <div class="modal-content">
            <div class="modal-body">
              <div id="inventory-purchase-form-title" class="modal-head">
                <h2 class="modal-title">
                  {{
                    isEditing ? 'Actualizar compra' : 'Registrar compra'
                  }}
                </h2>
              </div>
              <div class="purchase-modal-section">
                <div class="row gx-3">
                  <div class="col-lg-4">
                    <label class="form-label form-label-required">Proveedor</label>
                    <select v-model="supplierId" class="form-select">
                      <option value="">Seleccionar</option>
                      <option
                        v-for="supplier in props.suppliers"
                        :key="supplier.id"
                        :value="supplier.id"
                      >
                        {{ supplier.name }}
                      </option>
                    </select>
                  </div>
                  <div class="col-lg-4 mt-3 mt-lg-0">
                    <label class="form-label form-label-required">Tipo documento</label>
                    <select v-model="documentType" class="form-select">
                      <option value="">Seleccionar...</option>
                      <option value="receipt">Boleta</option>
                      <option value="invoice">Factura</option>
                    </select>
                  </div>
                  <div class="col-lg-4 mt-3 mt-lg-0">
                    <label class="form-label form-label-required">Serie - N°</label>
                    <input
                      v-model="documentNumber"
                      type="text"
                      class="form-control"
                      :placeholder="documentNumberPlaceholder"
                    />
                  </div>
                </div>
                <div class="row gx-3">
                  <div class="col-lg-4 mt-3">
                    <label class="form-label form-label-required">Fecha compra</label>
                    <input
                      v-model="purchaseDate"
                      type="date"
                      class="form-control"
                      :max="formatDate()"
                    />
                  </div>
                  <div class="col-lg-4 mt-3">
                    <label class="form-label">Fecha recepción</label>
                    <input
                      v-model="receivedAt"
                      type="date"
                      class="form-control"
                      :disabled="status !== 'received' || isEditing"
                      :max="formatDate()"
                    />
                  </div>
                  <div class="col-lg-4 mt-3">
                    <label class="form-label">Estado</label>
                    <select
                      v-model="status"
                      class="form-select"
                      :disabled="isEditing"
                    >
                      <option value="received">Recibida</option>
                      <option value="draft">Borrador</option>
                    </select>
                  </div>
                </div>
                <div v-if="!isEditing" class="row gx-3 mt-1">
                  <div class="col-lg-6 mt-3"><label class="form-label form-label-required">Sucursal</label><select v-model="branchId" class="form-select" required><option value="" disabled>Selecciona una sucursal</option><option v-for="branch in branches" :key="branch.id" :value="branch.id">{{ branch.name }}</option></select></div>
                  <div class="col-lg-6 mt-3"><label class="form-label form-label-required">Almacén de recepción</label><select v-model="warehouseId" class="form-select" required><option value="" disabled>Selecciona un almacén</option><option v-for="warehouse in selectedWarehouses" :key="warehouse.id" :value="warehouse.id">{{ warehouse.name }}</option></select></div>
                </div>

                <div class="mt-3">
                  <label class="form-label">Notas</label>
                  <textarea v-model="notes" class="form-control" rows="2"></textarea>
                </div>
              </div>

              <div class="purchase-modal-section mt-4">
                <div class="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                  <div>
                    <div class="purchase-section-title mb-1">Items de compra</div>
                    <div class="small text-muted">
                      El sistema convierte cada línea a unidad base de inventario sin perder la
                      presentación comercial.
                    </div>
                  </div>
                  <button class="btn btn-sm btn-out-secondary-cd" @click="addPurchaseItem">
                    <span class="las la-plus me-1" aria-hidden="true"></span>
                    Añadir item
                  </button>
                </div>

                <div class="table-responsive mt-3 purchase-lines-wrap">
                  <table class="table table-sm cd-data-table purchase-lines-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th class="form-label-required">MATERIAL</th>
                        <th>PRESENTACIÓN</th>
                        <th class="form-label-required">LOTE</th>
                        <th>VENCE</th>
                        <th class="form-label-required">CANTIDAD</th>
                        <th>COSTO</th>
                        <th>CANT. INV.</th>
                        <th>COSTO INV.</th>
                        <th>NOTAS</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(item, index) in purchaseItems" :key="getPurchaseItemKey(item)">
                        <td class="text-muted fw-semibold">{{ index + 1 }}</td>
                        <td>
                          <select
                            v-model="item.inventoryItemId"
                            class="form-select form-select-sm line-field line-producto"
                            @change="handleItemSelection(item)"
                          >
                            <option value="">Seleccionar</option>
                            <option
                              v-for="inventoryItem in props.items"
                              :key="inventoryItem.id"
                              :value="inventoryItem.id"
                            >
                              {{ inventoryItem.name
                              }}{{ inventoryItem.sku ? ` - ${inventoryItem.sku}` : '' }}
                            </option>
                          </select>
                          <div class="line-helper mt-1">
                            Unidad base: {{ getItemById(item.inventoryItemId)?.unit || '-' }}
                          </div>
                        </td>
                        <td>
                          <select
                            v-model="item.purchasePresentationId"
                            class="form-select form-select-sm line-field"
                            :disabled="!item.inventoryItemId"
                            @change="syncDraftItemDerivedValues(item)"
                          >
                            <option value="">Unidad base</option>
                            <option
                              v-for="presentation in getPresentationsForItem(
                                item.inventoryItemId,
                              ).filter(
                                (presentation) =>
                                  presentation.isActive ||
                                  presentation.id === item.purchasePresentationId,
                              )"
                              :key="presentation.id"
                              :value="presentation.id"
                            >
                              {{ presentation.name }} (1 = {{ presentation.conversionFactor }})
                            </option>
                          </select>
                          <div class="line-helper mt-1">
                            1 {{ getSelectedPresentation(item)?.name || 'unidad base' }} =
                            {{ getConversionFactor(item) }}
                            {{ getItemById(item.inventoryItemId)?.unit || 'unidades' }}
                          </div>
                        </td>
                        <td>
                          <input
                            v-model="item.lotNumber"
                            type="text"
                            class="form-control form-control-sm line-field"
                          />
                        </td>
                        <td>
                          <input
                            v-model="item.expirationDate"
                            type="date"
                            class="form-control form-control-sm line-field"
                          />
                        </td>
                        <td>
                          <input
                            v-model.number="item.purchaseQuantity"
                            type="number"
                            min="1"
                            class="form-control form-control-sm line-field"
                            @input="syncDraftItemDerivedValues(item)"
                          />
                        </td>
                        <td>
                          <input
                            v-model.number="item.purchaseUnitCost"
                            type="number"
                            min="0"
                            step="0.01"
                            class="form-control form-control-sm line-field"
                            @input="syncDraftItemDerivedValues(item)"
                          />
                        </td>
                        <td>
                          <div class="derived-chip">{{ item.quantity || 0 }}</div>
                        </td>
                        <td>
                          <div class="derived-chip">
                            {{
                              item.costPerUnit !== null
                                ? `S/ ${Number(item.costPerUnit).toFixed(2)}`
                                : '-'
                            }}
                          </div>
                        </td>
                        <td>
                          <input
                            v-model="item.notes"
                            type="text"
                            class="form-control form-control-sm line-field"
                          />
                        </td>
                        <td class="text-end">
                          <button
                            class="btn btn-sm btn-out-error-cd"
                            title="Quitar insumo"
                            aria-label="Quitar insumo"
                            @click="removeDraftPurchaseItem(index)"
                          >
                            <i class="las la-times" aria-hidden="true"></i>
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div class="purchase-summary mt-3">
                  <div class="purchase-summary-item">
                    <span class="text-muted">Líneas:</span>
                    <strong>{{ purchaseItems.length }}</strong>
                  </div>
                  <div class="purchase-summary-item">
                    <span class="text-muted">Cantidad total inventario:</span>
                    <strong>{{ totalQuantity }}</strong>
                  </div>
                </div>

                <div class="modal-actions">
                  <button class="btn btn-out-dark-cd" @click="closeForm">Cancelar</button>
                  <button
                    class="btn btn-primary-cd"
                    :disabled="submitGuard.disabled"
                    @click="
                      isEditing ? submitUpdatePurchase() : submitCreatePurchase()
                    "
                  >
                    {{ isEditing ? 'Actualizar' : 'Guardar' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<style scoped>
.purchase-modal-section + .purchase-modal-section {
  border-top: 1px solid var(--color-border);
  padding-top: 1rem;
}

.purchase-section-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--color-dark);
}

.purchase-lines-wrap {
  border: 1px solid var(--color-border);
  border-radius: var(--surface-radius-sm);
  overflow-x: auto;
  overflow-y: hidden;
}

.purchase-lines-table {
  min-width: 1120px;
}

.purchase-lines-table thead th {
  background: var(--table-header-bg);
  font-size: 0.73rem;
  letter-spacing: 0.03em;
  white-space: nowrap;
}

.purchase-lines-table td {
  vertical-align: top;
}

.line-field {
  min-width: 110px;
}

.line-producto {
  min-width: 220px;
}

.line-helper {
  font-size: 0.73rem;
  color: var(--color-text-muted);
  line-height: 1.3;
}

.derived-chip {
  min-height: 31px;
  display: inline-flex;
  align-items: center;
  padding: 0.35rem 0.55rem;
  border-radius: var(--meta-radius);
  background: var(--color-accent);
  color: var(--color-secondary);
  font-weight: 600;
  white-space: nowrap;
}

.purchase-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.5rem;
}

.purchase-summary-item {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.92rem;
}
</style>
