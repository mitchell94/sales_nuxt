<script setup lang="ts">
// imports
import Swal from 'sweetalert2'
import InvoiceView from '~/components/home/billing/invoices/InvoiceView.vue'
import InvoiceAdjustmentModal from '~/components/home/billing/invoices/InvoiceAdjustmentModal.vue'
import InvoiceReplacementModal from '~/components/home/billing/invoices/InvoiceReplacementModal.vue'
import Pagination from '~/components/home/Pagination.vue'
import type { InvoiceListItem } from '~/composables/useInvoice'
import type { PaginationMeta } from '~/types/pagination'

type InvoiceUI = InvoiceListItem & {
  customerName: string
  code: string
  dateLabel: string
  amountLabel: string
}

// composables
const { success, error } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const { formatDate } = useDate()
const { getStatusBadgeClass, translateStatus } = useUiLabels()
const { canAny } = useAuthorization()
const {
  getInvoices,
  cancelInvoice,
  downloadElectronicDocument,
  retryFiscalDelivery,
  syncElectronicStatus,
} = useInvoice()
// stores
const invoiceStore = useInvoiceStore()
const deleteGuard = useSubmitGuard()
const downloadGuard = useSubmitGuard()
const sunatGuard = useSubmitGuard()
const fiscalRetryGuard = useSubmitGuard()

// data
const invoices = ref<InvoiceUI[]>([])
const adjustmentInvoice = ref<InvoiceUI | null>(null)
const replacementInvoice = ref<InvoiceUI | null>(null)
const date = ref<string>(formatDate())
const searchParam = ref<string>('')
const statusFilter = ref<'all' | 'active' | 'cancelled'>('all')
const pagination = ref<PaginationMeta | null>(null)
const { page, limit, nextPage, prevPage, changeLimit, getPaginationFallback } = usePagination()
// functions
const canSyncElectronic = (invoice: InvoiceUI) =>
  canViewInvoices.value &&
  ['electronic_invoice', 'electronic_receipt'].includes(invoice.documentKind) &&
  !['accepted', 'accepted_with_observations'].includes(invoice.electronicStatus)

const canRetryFiscalDelivery = (invoice: InvoiceUI) =>
  canCreateInvoices.value &&
  ['electronic_invoice', 'electronic_receipt'].includes(invoice.documentKind) &&
  invoice.fiscalDeliveryOutbox !== null &&
  ['pending', 'retryable'].includes(invoice.fiscalDeliveryOutbox.status)

const canCreateReplacement = (invoice: InvoiceUI) =>
  canCreateInvoices.value &&
  invoice.adjustmentStatus === 'voided' &&
  !invoice.replacementInvoice &&
  invoice.adjustments.some(
    (adjustment) =>
      adjustment.adjustmentType === 'void_request' &&
      ['accepted', 'accepted_with_observations'].includes(adjustment.electronicStatus),
  )

const resolveInvoiceDescription = (invoice: InvoiceUI) => {
  const baseDescription = invoice.paymentDescription || 'Venta registrada'

  return invoice.status === 'cancelled' ? `Anulado · ${baseDescription}` : baseDescription
}

const loadInvoices = async () => {
  if (!canViewInvoices.value) {
    invoices.value = []
    pagination.value = null
    return
  }

  const response = await getInvoices({
    date: date.value,
    searchParam: searchParam.value,
    status: statusFilter.value,
    page: String(page.value),
    limit: String(limit.value),
  })

  if (response.success) {
    invoices.value = response.invoices.map((invoice) => ({
      ...invoice,
      customerName: invoice.customerLegalName || 'Cliente general',
      code: invoice.documentNumber || 'Pendiente',
      dateLabel: formatDate(invoice.issueDate || invoice.date, 'DD-MM-YYYY'),
      amountLabel: Number(invoice.totalAmount).toFixed(2),
    }))
    pagination.value = response.pagination ?? getPaginationFallback(response.invoices.length)
  }
}

const resetAndLoadInvoices = () => {
  page.value = 1
  loadInvoices()
}

// computed
const canViewInvoices = computed(() => canAny(['invoices.list']))
const canDeleteInvoices = computed(() => canAny(['invoices.drop']))
const canCreateInvoices = computed(() => canAny(['invoices.create']))
const canDownloadElectronicDocument = computed(() => canAny(['invoices.download-document']))
const canShowInvoiceActions = computed(
  () =>
    canViewInvoices.value ||
    canDeleteInvoices.value ||
    canCreateInvoices.value ||
    canDownloadElectronicDocument.value,
)

// watchers
watch([page, limit], () => {
  loadInvoices()
})

const submitCancelInvoice = async (invoice: InvoiceUI, cancellationReason: string) => {
  if (!canDeleteInvoices.value) return

  await deleteGuard.submit(async () => {
    const response = await cancelInvoice(invoice.id, { cancellationReason })

    if (response.success) {
      await loadInvoices()
      success('Comprobante anulado')
    }
  })
}

const openCancelInvoiceConfirmation = async (invoice: InvoiceUI) => {
  if (!canDeleteInvoices.value) return

  if (invoice.status === 'cancelled') return

  if (
    ['electronic_invoice', 'electronic_receipt'].includes(invoice.documentKind) &&
    ['accepted', 'accepted_with_observations'].includes(invoice.electronicStatus)
  ) {
    if (invoice.adjustmentStatus && invoice.adjustmentStatus !== 'none') {
      error('El comprobante ya tiene un ajuste electrónico en curso o aceptado')
      return
    }
    adjustmentInvoice.value = invoice
    return
  }

  const result = await Swal.fire({
    title: 'Anular comprobante',
    text: 'Se revertirán los pagos y montos asociados, y luego podrás volver a registrarlo si corresponde.',
    input: 'textarea',
    inputLabel: 'Motivo de anulación',
    inputPlaceholder: 'Describe por qué se está anulando este comprobante',
    inputAttributes: {
      maxlength: '500',
    },
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Sí, anular',
    cancelButtonText: 'Cancelar',
    inputValidator: (value) => {
      if (!String(value || '').trim()) return 'Debes ingresar el motivo de anulación'
      return undefined
    },
  })

  if (result.isConfirmed) {
    try {
      await submitCancelInvoice(invoice, String(result.value || '').trim())
    } catch (caughtError) {
      error(getRequestErrorMessage(caughtError, 'No se pudo anular el comprobante'))
    }
  }
}

const submitDownloadSunatDocument = async (invoice: InvoiceUI, document: 'xml' | 'cdr') => {
  if (!canDownloadElectronicDocument.value) return

  try {
    await downloadGuard.submit(async () => {
      const extension = document === 'xml' ? 'xml' : 'zip'
      await downloadElectronicDocument(
        invoice.id,
        document,
        `${document}-${invoice.code}.${extension}`,
      )
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo descargar el documento SUNAT'))
  }
}

const refreshInvoiceStatus = async (invoice: InvoiceUI) => {
  if (!canSyncElectronic(invoice)) return

  try {
    await sunatGuard.submit(async () => {
      const response = await syncElectronicStatus(invoice.id)

      if (response.success) {
        await loadInvoices()
        success(`Estado de ${invoice.code}: ${translateStatus(response.invoice.electronicStatus)}`)
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo actualizar el estado SUNAT'))
  }
}

const submitRetryFiscalDelivery = async (invoice: InvoiceUI) => {
  if (!canRetryFiscalDelivery(invoice)) return

  try {
    await fiscalRetryGuard.submit(async () => {
      const response = await retryFiscalDelivery(invoice.id)

      if (response.success) {
        await loadInvoices()
        success(`Entrega fiscal: ${translateStatus(response.delivery?.status || response.invoice?.electronicStatus)}`)
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo reintentar la entrega fiscal'))
  }
}

// lifecycle
onActivated(() => {
  loadInvoices()
})

watch(
  () => invoiceStore.refreshKey,
  () => {
    loadInvoices()
  },
)
</script>

<template>
  <div class="section-container">
    <div class="card card-form">
      <div class="card-body">
        <div class="row gx-3">
          <div class="col-md-auto">
            <input
              type="date"
              class="form-control"
              :max="formatDate()"
              v-model="date"
              @change="resetAndLoadInvoices"
            />
          </div>
          <div class="col mt-3 mt-md-0">
            <input
              type="text"
              class="form-control"
              placeholder="Buscar cliente o comprobante"
              v-model="searchParam"
              @keyup="resetAndLoadInvoices"
            />
          </div>
          <div class="col-md-3 mt-3 mt-md-0">
            <select class="form-select" v-model="statusFilter" @change="resetAndLoadInvoices">
              <option value="all">Todos los comprobantes</option>
              <option value="active">Solo vigentes</option>
              <option value="cancelled">Solo anulados</option>
            </select>
          </div>
        </div>
        <div class="mt-3">
          <div class="table-responsive">
            <table class="table table-sm table-bordered cd-data-table">
              <thead>
                <tr>
                  <th>CLIENTE</th>
                  <th>DESCRIPCIÓN</th>
                  <th>FECHA</th>
                  <th>CÓDIGO</th>
                  <th>ESTADO</th>
                  <th>TOTAL</th>
                  <th v-if="canShowInvoiceActions" class="table-actions">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in invoices" :key="item.id">
                  <td>{{ item.customerName }}</td>
                  <td>{{ resolveInvoiceDescription(item) }}</td>
                  <td>{{ item.dateLabel }}</td>
                  <td>{{ item.code }}</td>
                  <td>
                    <span :class="getStatusBadgeClass(item.status)">
                      {{ translateStatus(item.status) }}
                    </span>
                    <span
                      v-if="item.adjustmentStatus && item.adjustmentStatus !== 'none'"
                      class="mt-1"
                      :class="getStatusBadgeClass(item.adjustmentStatus)"
                    >
                      {{ translateStatus(item.adjustmentStatus) }}
                    </span>
                  </td>
                      <td class="text-nowrap">S/ {{ item.amountLabel }}</td>
                  <td v-if="canShowInvoiceActions" class="table-actions">
                    <div class="d-flex justify-content-center">
                      <button
                        v-if="canViewInvoices"
                        class="btn btn-sm btn-out-dark-cd"
                        title="Ver comprobante"
                        aria-label="Ver comprobante"
                        @click="invoiceStore.openModal(item)"
                      >
                        <i class="las la-eye" aria-hidden="true"></i>
                      </button>
                      <button
                        v-if="canSyncElectronic(item)"
                        class="btn btn-sm btn-out-secondary-cd"
                        :disabled="sunatGuard.disabled"
                        title="Actualizar estado SUNAT"
                        aria-label="Actualizar estado SUNAT"
                        @click="refreshInvoiceStatus(item)"
                      >
                        <i class="las la-sync" aria-hidden="true"></i>
                      </button>
                      <button
                        v-if="canRetryFiscalDelivery(item)"
                        class="btn btn-sm btn-out-secondary-cd"
                        :disabled="fiscalRetryGuard.disabled"
                        title="Reintentar envío fiscal"
                        aria-label="Reintentar envío fiscal"
                        @click="submitRetryFiscalDelivery(item)"
                      >
                        <i class="las la-redo-alt" aria-hidden="true"></i>
                      </button>
                      <button
                        v-if="canDownloadElectronicDocument && item.xmlStoragePath"
                        class="btn btn-sm btn-out-dark-cd"
                        :disabled="downloadGuard.disabled"
                        title="Descargar XML"
                        aria-label="Descargar XML"
                        @click="submitDownloadSunatDocument(item, 'xml')"
                      >
                        XML
                      </button>
                      <button
                        v-if="canDownloadElectronicDocument && item.cdrStoragePath"
                        class="btn btn-sm btn-out-dark-cd"
                        :disabled="downloadGuard.disabled"
                        title="Descargar CDR"
                        aria-label="Descargar CDR"
                        @click="submitDownloadSunatDocument(item, 'cdr')"
                      >
                        CDR
                      </button>
                      <button
                        v-if="canCreateReplacement(item)"
                        class="btn btn-sm btn-primary-cd"
                        title="Emitir comprobante reemplazante"
                        aria-label="Emitir comprobante reemplazante"
                        @click="replacementInvoice = item"
                      >
                        <i class="las la-redo-alt" aria-hidden="true"></i>
                      </button>
                      <button
                        v-if="
                          canDeleteInvoices &&
                          item.status !== 'cancelled' &&
                          (!item.adjustmentStatus || item.adjustmentStatus === 'none')
                        "
                        class="btn btn-sm btn-out-error-cd"
                        :disabled="deleteGuard.disabled"
                        title="Anular comprobante"
                        aria-label="Anular comprobante"
                        @click="openCancelInvoiceConfirmation(item)"
                      >
                        <i class="las la-ban" aria-hidden="true"></i>
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="invoices.length === 0">
                  <td :colspan="canShowInvoiceActions ? 7 : 6" class="text-center text-muted py-3">
                    Sin comprobantes registrados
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
  </div>
  <InvoiceView v-if="canViewInvoices" />
  <InvoiceAdjustmentModal
    :invoice="adjustmentInvoice"
    @close="adjustmentInvoice = null"
    @submitted="loadInvoices"
  />
  <InvoiceReplacementModal
    :invoice="replacementInvoice"
    @close="replacementInvoice = null"
    @submitted="loadInvoices"
  />
</template>
