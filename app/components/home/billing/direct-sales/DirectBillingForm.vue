<script setup lang="ts">
// imports
import { BILLING_DOCUMENT_TYPE_LABELS, BILLING_DOCUMENT_TYPE_VALUES } from '~/constants/billing'
import BillingDocumentPanel from '~/components/home/billing/shared/BillingDocumentPanel.vue'
import DirectBillingItemsPanel from '~/components/home/billing/direct-sales/form/DirectBillingItemsPanel.vue'
import DirectBillingPaymentPanel from '~/components/home/billing/direct-sales/form/DirectBillingPaymentPanel.vue'
import type { BillingRequestLikeError, InvoiceDocumentType } from '~/types/billing'
import type { ChargeLineUI, ChargePaymentUI } from '~/types/charge'
import type { InventoryItem, InventoryLot } from '~/types/inventory'
import type { FiscalAffectationType } from '~/composables/useFiscalTax'
import type { InvoiceSeriesEmitter, InvoiceSeriesItem } from '~/composables/useInvoiceSeries'
import type { Branch } from '~/types/branch'

// composables
const { success, error, warning } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const { formatDate } = useDate()
const { getInventoryItems } = useInventoryItems()
const { getInventoryLots } = useInventoryLots()
const { createCharge } = useCharge()
const { getInvoiceSeries, getInvoiceSeriesEmitters } = useInvoiceSeries()
const { getFiscalTaxConfiguration, previewTax } = useFiscalTax()
const { can } = useAuthorization()
const { listBranches } = useBranches()
const submitGuard = useSubmitGuard({ idempotent: true })

// data
const inventoryItems = ref<InventoryItem[]>([])
const inventoryLots = ref<InventoryLot[]>([])
const branches = ref<Branch[]>([])
const branchId = ref('')
const warehouseId = ref('')
const selectedBranch = computed(() => branches.value.find((branch) => branch.id === branchId.value) || null)
const selectedWarehouses = computed(() => selectedBranch.value?.warehouses.filter((warehouse) => warehouse.isActive) || [])
const lines = ref<ChargeLineUI[]>([
  { lineType: 'inventory_product', inventoryItemId: '', inventoryLotId: '', quantity: 1, unitPriceAmount: 0, discountAmount: 0 },
])
const payments = ref<ChargePaymentUI[]>([{ method: 'cash', amount: 0 }])
const chargeDate = ref(formatDate())
const description = ref('')
const selectedDocumentType = ref<InvoiceDocumentType>(BILLING_DOCUMENT_TYPE_VALUES.internalTicket)
const fiscalEmitterId = ref<string | null>(null)
const fiscalEmitters = ref<InvoiceSeriesEmitter[]>([])
const invoiceSeriesId = ref<string | null>(null)
const invoiceSeriesLabel = ref<string | null>(null)
const affectationTypes = ref<FiscalAffectationType[]>([])
const taxPreview = ref<{
  taxAmount: number
  totalAmount: number
  lines: Array<{ taxTreatmentSnapshot: Record<string, unknown> }>
} | null>(null)
const activeSeriesByType = ref<Record<InvoiceDocumentType, InvoiceSeriesItem[]>>({
  [BILLING_DOCUMENT_TYPE_VALUES.internalTicket]: [],
  [BILLING_DOCUMENT_TYPE_VALUES.electronicInvoice]: [],
  [BILLING_DOCUMENT_TYPE_VALUES.electronicReceipt]: [],
})
const loadingInventory = ref(false)
const initialized = ref(false)
const previewLoading = ref(false)

const {
  billingRecipient,
  billingRecipientDocumentNumberValidationMessage,
  billingRecipientDocumentTypeValidationMessage,
  billingRecipientLegalNameValidationMessage,
  billingRecipientTitle,
  billingRecipientValidationMessage,
  hasValidBillingRecipient,
  lookupBillingRecipientRuc,
  normalizeDigits,
  rucLookupLoading,
  resetBillingRecipient,
} = useInvoiceBillingRecipient(selectedDocumentType)

// functions
const documentTypeLabel = (value: string) => {
  return BILLING_DOCUMENT_TYPE_LABELS[value as InvoiceDocumentType] || value
}

const getActiveSeriesForType = (documentType: InvoiceDocumentType) =>
  activeSeriesByType.value[documentType]

const getSelectableSeriesForType = (documentType: InvoiceDocumentType) => {
  const series = getActiveSeriesForType(documentType)
  if (documentType === BILLING_DOCUMENT_TYPE_VALUES.internalTicket) return series

  return series.filter(
    (item) =>
      item.fiscalEmitter?.emissionProfile === 'cpe_third_category' &&
      item.fiscalEmitter?.sunatConfigurationStatus === 'ready',
  )
}

const selectedInvoiceSeries = computed(
  () =>
    getActiveSeriesForType(selectedDocumentType.value).find(
      (series) => series.id === invoiceSeriesId.value,
    ) || null,
)
const selectedFiscalEmitter = computed(
  () => fiscalEmitters.value.find((emitter) => emitter.id === fiscalEmitterId.value) || null,
)
const emitterDefaultAffectationTypeId = computed(
  () =>
    selectedInvoiceSeries.value?.fiscalEmitter?.defaultAffectationTypeId ||
    selectedFiscalEmitter.value?.defaultAffectationTypeId ||
    null,
)

const lineTotal = (line: ChargeLineUI) =>
  Number(
    (
      Math.max(Number(line.quantity) || 0, 0) * Math.max(Number(line.unitPriceAmount) || 0, 0) -
      Math.max(Number(line.discountAmount) || 0, 0)
    ).toFixed(2),
  )

const localTotalAmount = computed(() =>
  Number(lines.value.reduce((sum, line) => sum + lineTotal(line), 0).toFixed(2)),
)
const totalAmount = computed(() =>
  selectedDocumentType.value === BILLING_DOCUMENT_TYPE_VALUES.internalTicket
    ? localTotalAmount.value
    : (taxPreview.value?.totalAmount ?? localTotalAmount.value),
)
const paidAmount = computed(() =>
  Number(
    payments.value.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0).toFixed(2),
  ),
)
const remainingAmount = computed(() => Number((totalAmount.value - paidAmount.value).toFixed(2)))
const hasValidLines = computed(
  () =>
    lines.value.length > 0 &&
    lines.value.every((line) => {
      const hasOrigin =
        (line.lineType === 'inventory_product' &&
          Boolean(line.inventoryItemId && line.inventoryLotId)) ||
        (line.lineType !== 'inventory_product' &&
          Boolean(line.concept?.trim()))
      return hasOrigin && line.quantity > 0 && line.unitPriceAmount > 0 && lineTotal(line) > 0
    }),
)
const hasValidPayments = computed(
  () =>
    payments.value.length > 0 &&
    payments.value.every((payment) => payment.amount > 0) &&
    Math.abs(remainingAmount.value) < 0.005,
)
const canAddPayment = computed(
  () =>
    hasValidLines.value &&
    remainingAmount.value > 0 &&
    payments.value.every((payment) => Number(payment.amount) >= 0),
)
const documentTypeOptions = computed(() => [
  {
    value: BILLING_DOCUMENT_TYPE_VALUES.internalTicket,
    label: 'Ticket interno',
    enabled: activeSeriesByType.value[BILLING_DOCUMENT_TYPE_VALUES.internalTicket].length > 0,
    help: 'Disponible para cualquier tipo de emisor. No depende de SUNAT.',
  },
  {
    value: BILLING_DOCUMENT_TYPE_VALUES.electronicReceipt,
    label: 'Boleta electrónica',
    enabled: getSelectableSeriesForType(BILLING_DOCUMENT_TYPE_VALUES.electronicReceipt).length > 0,
    help: 'Requiere configuración SUNAT lista y serie B activa.',
  },
  {
    value: BILLING_DOCUMENT_TYPE_VALUES.electronicInvoice,
    label: 'Factura electrónica',
    enabled: getSelectableSeriesForType(BILLING_DOCUMENT_TYPE_VALUES.electronicInvoice).length > 0,
    help: 'Requiere configuración SUNAT lista y serie F activa.',
  },
])

const selectedDocumentTypeHelp = computed(
  () =>
    documentTypeOptions.value.find((option) => option.value === selectedDocumentType.value)?.help ||
    '',
)

const canSubmit = computed(() =>
  Boolean(
    can('charges.create') &&
    branchId.value &&
    warehouseId.value &&
    chargeDate.value &&
    invoiceSeriesId.value &&
    hasValidLines.value &&
    hasValidPayments.value &&
    hasValidBillingRecipient.value &&
    (selectedDocumentType.value === BILLING_DOCUMENT_TYPE_VALUES.internalTicket ||
      Boolean(taxPreview.value)),
  ),
)

const loadAffectationTypes = async () => {
  if (!can('charges.create')) return
  try {
    const response = await getFiscalTaxConfiguration()
    affectationTypes.value = response.success ? response.affectationTypes || [] : []
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudieron cargar los tipos de afectación'))
  }
}

const calculateTaxTotals = async () => {
  taxPreview.value = null
  if (selectedDocumentType.value === BILLING_DOCUMENT_TYPE_VALUES.internalTicket) return
  if (!invoiceSeriesId.value)
    return void warning('Selecciona una serie activa para calcular los totales')
  if (!chargeDate.value) return void warning('La fecha del comprobante es obligatoria')
  if (!hasValidLines.value)
    return void warning('Completa correctamente los ítems antes de calcular los totales')
  if (!hasValidBillingRecipient.value) return void warning(billingRecipientValidationMessage.value)
  previewLoading.value = true
  try {
    const response = await previewTax({
      invoiceSeriesId: invoiceSeriesId.value,
      issueDate: chargeDate.value,
      pricesIncludeTax: true,
      lines: lines.value.map((line) => ({
        lineType: line.lineType,
        inventoryItemId: line.inventoryItemId || null,
        affectationTypeId: line.affectationTypeId || null,
        quantity: Number(line.quantity),
        unitPriceAmount: Number(line.unitPriceAmount),
        discountAmount: Number(line.discountAmount || 0),
      })),
    })
    taxPreview.value = response.success ? response.preview : null
  } catch (caughtError) {
    taxPreview.value = null
    error(getRequestErrorMessage(caughtError, 'No se pudieron calcular los totales fiscales'))
  } finally {
    previewLoading.value = false
  }
}

const loadInventory = async () => {
  if (!can('inventory.items.list') || !can('inventory.lots.list')) return
  loadingInventory.value = true
  try {
    const [itemsResponse, lotsResponse] = await Promise.all([
      getInventoryItems({ isActive: 'true', page: '1', limit: '100' }),
      getInventoryLots({ warehouseId: warehouseId.value, onlyAvailable: 'true', page: '1', limit: '100' }),
    ])
    inventoryItems.value = itemsResponse.success ? itemsResponse.items : []
    inventoryLots.value = lotsResponse.success ? lotsResponse.lots : []
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo cargar el inventario para la venta'))
  } finally {
    loadingInventory.value = false
  }
}

const loadSeries = async () => {
  if (!canReadBillingSeries.value) return
  try {
    if (!fiscalEmitterId.value) {
      activeSeriesByType.value = {
        [BILLING_DOCUMENT_TYPE_VALUES.internalTicket]: [],
        [BILLING_DOCUMENT_TYPE_VALUES.electronicReceipt]: [],
        [BILLING_DOCUMENT_TYPE_VALUES.electronicInvoice]: [],
      }
      applySelectedSeries()
      return
    }
    const response = await getInvoiceSeries(fiscalEmitterId.value)
    const series = response.success ? response.invoiceSeries.filter((item) => item.isActive) : []
    activeSeriesByType.value = {
      [BILLING_DOCUMENT_TYPE_VALUES.internalTicket]: series.filter(
        (item) => item.documentType === BILLING_DOCUMENT_TYPE_VALUES.internalTicket,
      ),
      [BILLING_DOCUMENT_TYPE_VALUES.electronicReceipt]: series.filter(
        (item) => item.documentType === BILLING_DOCUMENT_TYPE_VALUES.electronicReceipt,
      ),
      [BILLING_DOCUMENT_TYPE_VALUES.electronicInvoice]: series.filter(
        (item) => item.documentType === BILLING_DOCUMENT_TYPE_VALUES.electronicInvoice,
      ),
    }
    applySelectedSeries()
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo consultar la serie activa'))
  }
}

const applySelectedSeries = () => {
  const options = getSelectableSeriesForType(selectedDocumentType.value)
  const currentSeries =
    options.find((series) => series.id === invoiceSeriesId.value) ||
    (options.length === 1 ? options[0] : null)
  invoiceSeriesId.value = currentSeries?.id || null
  invoiceSeriesLabel.value = currentSeries
    ? `${documentTypeLabel(currentSeries.documentType)} / ${currentSeries.series} · ${currentSeries.fiscalEmitter?.legalName || 'Emisor fiscal'}`
    : null
}

const loadFiscalEmitters = async () => {
  if (!canReadBillingSeries.value) return
  try {
    const response = await getInvoiceSeriesEmitters()
    fiscalEmitters.value = response.success ? response.fiscalEmitters : []
    if (!fiscalEmitters.value.some((emitter) => emitter.id === fiscalEmitterId.value)) {
      fiscalEmitterId.value =
        fiscalEmitters.value.length === 1 ? fiscalEmitters.value[0]?.id || null : null
    }
    await loadSeries()
  } catch (caughtError) {
    fiscalEmitters.value = []
    fiscalEmitterId.value = null
    await loadSeries()
    error(
      getRequestErrorMessage(
        caughtError,
        'No se pudieron consultar los emisores fiscales disponibles',
      ),
    )
  }
}

const fiscalEmitterOptions = computed(() =>
  fiscalEmitters.value.map((emitter) => ({
    value: emitter.id,
    label: `${emitter.legalName} (${emitter.documentNumber})`,
  })),
)

const invoiceSeriesOptions = computed(() =>
  getSelectableSeriesForType(selectedDocumentType.value).map((series) => ({
    value: series.id,
    label: `${series.series} · ${series.fiscalEmitter?.legalName || 'Emisor fiscal'} (${series.fiscalEmitter?.documentNumber || 'RUC no disponible'})`,
  })),
)

const resetDirectBillingForm = () => {
  lines.value = [
    { lineType: 'inventory_product', inventoryItemId: '', inventoryLotId: '', quantity: 1, unitPriceAmount: 0, discountAmount: 0 },
  ]
  payments.value = [{ method: 'cash', amount: 0 }]
  chargeDate.value = formatDate()
  description.value = ''
  selectedDocumentType.value = BILLING_DOCUMENT_TYPE_VALUES.internalTicket
  taxPreview.value = null
  resetBillingRecipient()
  applySelectedSeries()
}

const submitDirectBilling = async () => {
  if (!canSubmit.value || !invoiceSeriesId.value) {
    if (
      selectedDocumentType.value !== BILLING_DOCUMENT_TYPE_VALUES.internalTicket &&
      !taxPreview.value
    )
      warning('Calcula los totales fiscales antes de registrar la venta')
    return
  }
  const billingRecipientDocumentNumber = normalizeDigits(billingRecipient.documentNumber)
  const billingRecipientLegalName = billingRecipient.legalName.trim()
  const billingRecipientEmail = billingRecipient.email.trim()
  const hasBillingRecipientData = Boolean(
    billingRecipientDocumentNumber || billingRecipientLegalName || billingRecipientEmail,
  )
  try {
    await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
      try {
        const response = await createCharge(
          {
            chargeDate: chargeDate.value,
            branchId: branchId.value,
            warehouseId: warehouseId.value,
            description: description.value || null,
            invoiceSeriesId: invoiceSeriesId.value,
            documentType: selectedDocumentType.value,
            billingRecipientDocumentType: hasBillingRecipientData
              ? billingRecipient.documentType
              : null,
            billingRecipientDocumentNumber: billingRecipientDocumentNumber || null,
            billingRecipientLegalName: billingRecipientLegalName || null,
            billingRecipientEmail: billingRecipientEmail || null,
            items: lines.value.map((line) => ({
              lineType: line.lineType,
              inventoryItemId: line.inventoryItemId,
              inventoryLotId: line.inventoryLotId,
              inventoryPresentationId: line.inventoryPresentationId,
              affectationTypeId: line.affectationTypeId || null,
              concept: line.concept,
              unit: line.unit,
              quantity: Number(line.quantity),
              unitPriceAmount: Number(line.unitPriceAmount),
              discountAmount: Number(line.discountAmount || 0),
            })),
            payments: payments.value.map((payment) => ({
              method: payment.method,
              amount: Number(payment.amount),
              date: chargeDate.value,
            })),
            pricesIncludeTax: true,
          },
          { idempotencyKey },
        )
        success(`Venta registrada: ${response.charge.invoice.documentNumber}`)
        resetDirectBillingForm()
        return response
      } catch (caughtError) {
        const requestError = caughtError as BillingRequestLikeError
        const status = requestError.response?.status
        const errorCode = requestError.data?.code || requestError.response?._data?.code
        if (!status || status >= 500 || errorCode === 'IDEMPOTENCY_IN_PROGRESS')
          keepIdempotencyKey()
        throw caughtError
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo registrar la venta directa'))
  }
}

// computed
const canReadBillingSeries = computed(() => can('invoice-series.current-active'))

// watchers
watch(selectedDocumentType, () => {
  taxPreview.value = null
  applySelectedSeries()
  resetBillingRecipient()
})
watch(fiscalEmitterId, async () => {
  taxPreview.value = null
  await loadSeries()
})
watch(
  [chargeDate, invoiceSeriesId, () => JSON.stringify(lines.value), hasValidBillingRecipient],
  () => {
    taxPreview.value = null
  },
)
watch(totalAmount, (nextTotal, previousTotal) => {
  const payment = payments.value[0]
  if (
    payments.value.length === 1 &&
    payment &&
    (payment.amount === 0 || payment.amount === previousTotal)
  ) {
    payment.amount = nextTotal
  }
})
const loadDirectBillingForm = async () => {
  const branchesPromise = listBranches().then((items) => {
    branches.value = items
    if (!branches.value.some((branch) => branch.id === branchId.value)) branchId.value = branches.value[0]?.id || ''
    if (!selectedWarehouses.value.some((warehouse) => warehouse.id === warehouseId.value)) warehouseId.value = selectedWarehouses.value[0]?.id || ''
  })
  await branchesPromise
  await Promise.all([loadInventory(), loadAffectationTypes()])
  await loadFiscalEmitters()
}

watch(branchId, () => {
  warehouseId.value = selectedWarehouses.value[0]?.id || ''
  if (warehouseId.value) void loadInventory()
})
watch(warehouseId, () => {
  if (warehouseId.value) void loadInventory()
})

// lifecycle
onMounted(async () => {
  await loadDirectBillingForm()
})

onActivated(async () => {
  if (!initialized.value) {
    initialized.value = true
    return
  }
  await loadDirectBillingForm()
})
</script>

<template>
  <section class="section-container">
    <div class="charge-header">
      <div class="card card-form">
        <div class="card-body">
          <div class="card-head">
            <div>
              <h2 class="card-title">Datos de la venta</h2>
              <p class="card-subtitle">Registra una venta al contado desde los productos disponibles en inventario.</p>
            </div>
          </div>
        </div>
      </div>

      <BillingDocumentPanel
        v-model:selected-document-type="selectedDocumentType"
        v-model:fiscal-emitter-id="fiscalEmitterId"
        :billing-recipient="billingRecipient"
        :billing-recipient-document-number-validation-message="
          billingRecipientDocumentNumberValidationMessage
        "
        :billing-recipient-document-type-validation-message="
          billingRecipientDocumentTypeValidationMessage
        "
        :billing-recipient-legal-name-validation-message="
          billingRecipientLegalNameValidationMessage
        "
        :billing-recipient-title="billingRecipientTitle"
        :can-read-billing-series="canReadBillingSeries"
        :date="chargeDate"
        :document-type-options="documentTypeOptions"
        :fiscal-emitter-options="fiscalEmitterOptions"
        :invoice-series-id="invoiceSeriesId"
        :invoice-series-label="invoiceSeriesLabel"
        :invoice-series-options="invoiceSeriesOptions"
        :lookup-billing-recipient-ruc="lookupBillingRecipientRuc"
        :ruc-lookup-loading="rucLookupLoading"
        :selected-document-type-help="selectedDocumentTypeHelp"
        :show-billing-recipient-for-internal="true"
        @update:invoice-series-id="invoiceSeriesId = $event"
      />
      <div class="card card-form mt-3"><div class="card-body"><div class="row g-3">
        <div class="col-12 col-md-6">
          <label class="form-label form-label-required" for="sale-branch">Sucursal</label>
          <select id="sale-branch" v-model="branchId" class="form-select" required>
            <option value="" disabled>Selecciona una sucursal</option>
            <option v-for="branch in branches" :key="branch.id" :value="branch.id">{{ branch.name }}</option>
          </select>
        </div>
        <div class="col-12 col-md-6">
          <label class="form-label form-label-required" for="sale-warehouse">Almacén</label>
          <select id="sale-warehouse" v-model="warehouseId" class="form-select" required>
            <option value="" disabled>Selecciona un almacén</option>
            <option v-for="warehouse in selectedWarehouses" :key="warehouse.id" :value="warehouse.id">{{ warehouse.name }}</option>
          </select>
        </div>
      </div></div></div>
    </div>

    <div class="charge-items">
      <div class="card card-form items-panel">
        <div class="card-body">
          <DirectBillingItemsPanel
            v-model:lines="lines"
            :inventory-items="inventoryItems"
            :inventory-lots="inventoryLots"
            :affectation-types="affectationTypes"
            :emitter-default-affectation-type-id="emitterDefaultAffectationTypeId"
            :is-electronic-document="
              selectedDocumentType !== BILLING_DOCUMENT_TYPE_VALUES.internalTicket
            "
            :loading-inventory="loadingInventory"
            :line-total="lineTotal"
            :total-amount="totalAmount"
          />
        </div>
      </div>

      <div class="card card-form payment-panel">
        <div class="card-body">
          <DirectBillingPaymentPanel
            v-model:payments="payments"
            :calculate-tax-totals="calculateTaxTotals"
            :can-add-payment="canAddPayment"
            :can-submit="canSubmit"
            :paid-amount="paidAmount"
            :is-electronic-document="selectedDocumentType !== BILLING_DOCUMENT_TYPE_VALUES.internalTicket"
            :preview-loading="previewLoading"
            :remaining-amount="remainingAmount"
            :has-valid-payments="hasValidPayments"
            :submit-direct-billing="submitDirectBilling"
            :submit-guard-disabled="submitGuard.disabled"
            :tax-preview="taxPreview"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.section-container {
  grid-template-columns: 1fr;
  grid-template-areas: 'ch' 'ci';
}

.charge-header {
  grid-area: ch;
  display: grid;
  gap: var(--section-stack-gap);
}

.charge-items {
  grid-area: ci;
  display: grid;
  gap: var(--section-stack-gap);
}

@media (min-width: 768px) {
  .charge-header,
  .charge-items {
    gap: var(--section-stack-gap-lg);
  }
}

@media (min-width: 992px) {
  .charge-items {
    grid-template-columns: 2fr 1fr;
  }
}
</style>
