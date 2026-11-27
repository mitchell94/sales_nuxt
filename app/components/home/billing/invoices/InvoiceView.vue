<script setup lang="ts">
// imports
import type { BillingInvoiceUI } from '~/stores/invoiceStore'
import { buildInvoicePdfFilename } from '~/utils/invoicePdfFilename'
import { formatInstant } from '~/utils/temporal'
import type { InvoicePdfFormat } from '~/composables/useInvoicePdf'

type InvoiceUI = BillingInvoiceUI & {
  payments: Array<
    BillingInvoiceUI['payments'][number] & {
      isVoided?: boolean
      voidedAt?: string | null
    }
  >
}

// composables
const { getStatusBadgeClass, translateStatus } = useUiLabels()
const { error } = useToast()
const { generateInvoicePdf } = useInvoicePdf()
const { getRequestErrorMessage } = useRequestFeedback()
const downloadGuard = useSubmitGuard()
const { downloadAdjustmentDocument } = useInvoice()

const paymentMethods = {
  cash: 'EFECTIVO',
  card: 'TARJETA',
  transfer: 'TRANSFERENCIA',
  yape: 'YAPE',
  plin: 'PLIN',
}

// stores
const invoiceStore = useInvoiceStore()
// data
const invoice = ref<InvoiceUI | null>(null)

// functions
const getPaymentMethodLabel = (method: string) =>
  paymentMethods[method as keyof typeof paymentMethods] || method

// computed
const paymentsSectionLabel = computed(() =>
  invoice.value?.status === 'cancelled' ? 'Pagos revertidos' : 'Pagos',
)

const getInvoicePaymentStatus = (
  item: NonNullable<typeof invoice.value>['payments'][number],
) => {
  if (item.isVoided) return 'reversed'
  if (item.isReferenced) return 'referenced'
  return invoice.value?.status === 'cancelled' ? 'reversed' : 'active'
}

const paymentTotalLabel = computed(() =>
  invoice.value?.status === 'cancelled' ? 'TOTAL REVERTIDO' : 'TOTAL PAGADO',
)

const submitDownloadInvoicePdf = async (format: InvoicePdfFormat = 'ticket') => {
  const currentInvoice = invoice.value

  if (!currentInvoice?.id) {
    error('No se encontró el comprobante')
    return
  }

  try {
    await downloadGuard.submit(async () => {
      await generateInvoicePdf(
        {
          recipientName: currentInvoice.customerLegalName || 'Cliente',
          recipientDocumentNumber: currentInvoice.customerDocumentNumber || null,
          documentKind: currentInvoice.documentKind,
          code: currentInvoice.code,
          dateLabel: currentInvoice.dateLabel,
          subtotalAmount: Number(currentInvoice.subtotalAmount),
          taxAmount: Number(currentInvoice.taxAmount),
          totalAmount: Number(currentInvoice.totalAmount),
          fiscalEmitter: currentInvoice.fiscalEmitterSnapshot,
          paymentDescription: currentInvoice.paymentDescription,
          invoiceItems: currentInvoice.invoiceItems.map((item) => ({
            concept: item.concept,
            quantity: Number(item.quantity),
            unitPrice: Number(item.unitPrice),
            subtotalAmount: Number(item.subtotalAmount),
            taxAmount: Number(item.taxAmount),
            taxAffectationCode: item.taxAffectationCode,
            lineTotal: Number(item.lineTotal),
          })),
        },
        buildInvoicePdfFilename(currentInvoice.code, format),
        { format },
      )
    })
  } catch (caughtError) {
    console.error(caughtError)
    error(getRequestErrorMessage(caughtError, 'No se pudo descargar el comprobante'))
  }
}

const submitDownloadAdjustmentDocument = async (
  adjustmentType: 'credit_note' | 'void_request',
  adjustmentId: string,
  documentNumber: string | null,
  document: 'xml' | 'cdr',
) => {
  try {
    await downloadGuard.submit(async () => {
      const extension = document === 'xml' ? 'xml' : 'zip'
      await downloadAdjustmentDocument(
        adjustmentType,
        adjustmentId,
        document,
        `${document}-${documentNumber || adjustmentId}.${extension}`,
      )
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo descargar el documento del ajuste'))
  }
}

// watchers
watch(
  () => invoiceStore.invoice,
  (newValue) => {
    invoice.value = newValue ? { ...newValue, payments: [...newValue.payments] } : null
  },
  { immediate: true },
)

// lifecycle
onUnmounted(() => {
  invoiceStore.closeModal()
})
</script>

<template>
  <Teleport to="body">
    <div
      class="modal fade show d-block"
      tabindex="-1"
      v-if="invoiceStore.isOpen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoiceview-title"
    >
      <Transition enter-active-class="modal-enter" appear>
        <div class="modal-dialog modal-xl">
          <div class="modal-content">
            <div class="modal-body">
              <div class="modal-head">
                <h2 class="modal-title" id="invoiceview-title">Detalle del comprobante</h2>
              </div>
              <div
                v-if="invoice?.status === 'cancelled'"
                class="alert alert-warning d-flex align-items-center gap-2 mb-3"
              >
                <i class="las la-exclamation-triangle fs-5" aria-hidden="true"></i>
                <span>
                  {{
                    invoice.replacementOfInvoiceId
                      ? 'Este comprobante reemplazante fue anulado localmente. El pago del comprobante original se conserva.'
                      : 'Este comprobante fue anulado. Sus pagos y movimientos de caja fueron revertidos.'
                  }}
                </span>
              </div>
              <div
                v-if="invoice?.replacementOfInvoice"
                class="alert alert-info d-flex align-items-center gap-2 mb-3"
              >
                <i class="las la-link fs-5" aria-hidden="true"></i>
                <span>
                  Este comprobante reemplaza a {{ invoice.replacementOfInvoice.documentNumber }}
                  y reutiliza sus pagos registrados.
                </span>
              </div>
              <div
                v-if="invoice?.replacementInvoice"
                class="alert alert-info d-flex align-items-center gap-2 mb-3"
              >
                <i class="las la-redo-alt fs-5" aria-hidden="true"></i>
                <span>
                  Fue reemplazado por {{ invoice.replacementInvoice.documentNumber }}.
                  Estado SUNAT: {{ translateStatus(invoice.replacementInvoice.electronicStatus) }}.
                </span>
              </div>
              <div
                v-if="invoice?.adjustmentStatus && invoice.adjustmentStatus !== 'none'"
                class="alert alert-info d-flex align-items-center gap-2 mb-3"
              >
                <i class="las la-file-invoice fs-5" aria-hidden="true"></i>
                <span>Estado del ajuste electrónico: {{ translateStatus(invoice.adjustmentStatus) }}</span>
              </div>
              <div
                v-if="invoice?.status === 'cancelled' && invoice.cancellationReason"
                class="mb-3"
              >
                <label class="form-label">Motivo de anulación</label>
                <textarea
                  class="form-control"
                  rows="2"
                  disabled
                  :value="invoice.cancellationReason"
                ></textarea>
              </div>
              <div class="row gx-3">
                <div class="col-md-3">
                  <label class="form-label">Cliente</label>
                  <input type="text" class="form-control" disabled :value="invoice?.customerLegalName || 'Cliente general'" />
                </div>
                <div class="col-md-3 mt-3 mt-md-0">
                  <label class="form-label">Código</label>
                  <input type="text" class="form-control" disabled :value="invoice?.code" />
                </div>
                <div class="col-md-3 mt-3 mt-md-0">
                  <label class="form-label">Fecha</label>
                  <input type="text" class="form-control" disabled :value="invoice?.dateLabel" />
                </div>
                <div class="col-md-3 mt-3 mt-md-0">
                  <label class="form-label">Estado</label>
                  <input
                    type="text"
                    class="form-control"
                    disabled
                    :value="translateStatus(invoice?.status)"
                  />
                </div>
              </div>

              <div class="row gx-3">
                <div class="col-md-8 mt-3">
                  <label class="form-label">Receptor fiscal</label>
                  <input
                    type="text"
                    class="form-control"
                    disabled
                    :value="invoice?.customerLegalName || ''"
                  />
                </div>
                <div class="col-md-3 mt-3">
                  <label class="form-label">Documento receptor</label>
                  <input
                    type="text"
                    class="form-control"
                    disabled
                    :value="invoice?.customerDocumentNumber || ''"
                  />
                </div>
                <div class="col-md-3 mt-3">
                  <label class="form-label">Correo receptor</label>
                  <input
                    type="text"
                    class="form-control"
                    disabled
                    :value="invoice?.customerEmail || ''"
                  />
                </div>
              </div>

              <div class="row gx-3">
                <div class="col-md-6 mt-3">
                  <label class="form-label">Descripción del pago</label>
                  <input
                    type="text"
                    class="form-control"
                    disabled
                    :value="
                      invoice?.paymentDescription || 'Venta registrada'
                    "
                  />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label">Monto cobrado</label>
                  <input
                    type="text"
                    class="form-control"
                    disabled
                    :value="invoice ? `S/ ${Number(invoice.totalAmount).toFixed(2)}` : ''"
                  />
                </div>
              </div>

              <div class="table-responsive mt-4">
                <table class="table table-sm table-bordered table-custom cd-data-table">
                  <thead class="table-light">
                    <tr>
                      <th>DETALLE DEL COMPROBANTE</th>
                      <th>CANT.</th>
                      <th>P. UNIT.</th>
                      <th>SUB TOTAL</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="item in invoice?.invoiceItems" :key="item.id">
                      <td>{{ item.concept }}</td>
                      <td>{{ item.quantity }}</td>
                      <td>S/ {{ Number(item.unitPrice).toFixed(2) }}</td>
                      <td>S/ {{ Number(item.lineTotal).toFixed(2) }}</td>
                    </tr>
                    <tr v-if="!invoice?.invoiceItems?.length">
                      <td colspan="4" class="text-center text-muted">Sin detalle asociado</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div v-if="invoice?.adjustments?.length" class="table-responsive mt-4">
                <table class="table table-sm table-bordered table-custom cd-data-table">
                  <thead class="table-light">
                    <tr><th>AJUSTE SUNAT</th><th>MOTIVO</th><th>ESTADO</th><th>DOCUMENTOS</th></tr>
                  </thead>
                  <tbody>
                    <tr v-for="item in invoice.adjustments" :key="item.id">
                      <td>{{ item.documentNumber || (item.adjustmentType === 'credit_note' ? 'Nota de crédito' : 'Comunicación de baja') }}</td>
                      <td>{{ item.reason }}</td>
                      <td>
                        <span :class="getStatusBadgeClass(item.electronicStatus)">
                          {{ translateStatus(item.electronicStatus) }}
                        </span>
                      </td>
                      <td>
                        <button v-if="item.xmlStoragePath" class="btn btn-sm btn-out-secondary-cd me-1" :disabled="downloadGuard.disabled" @click="submitDownloadAdjustmentDocument(item.adjustmentType, item.id, item.documentNumber, 'xml')">XML</button>
                        <button v-if="item.cdrStoragePath" class="btn btn-sm btn-out-secondary-cd" :disabled="downloadGuard.disabled" @click="submitDownloadAdjustmentDocument(item.adjustmentType, item.id, item.documentNumber, 'cdr')">CDR</button>
                        <span v-if="!item.xmlStoragePath && !item.cdrStoragePath" class="text-muted small">En procesamiento</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

            </div>
            <div class="modal-body border-top">
              <label class="form-label">{{ paymentsSectionLabel }}</label>
              <div class="table-responsive">
                <table class="table table-sm table-bordered table-custom cd-data-table">
                  <thead class="table-light">
                    <tr>
                      <th>HORA</th>
                      <th>MÉTODO</th>
                      <th>ESTADO</th>
                      <th>MONTO</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="item in invoice?.payments" :key="item.id">
                      <td>
                        {{ formatInstant(item.createdAt).split(' ').at(-1) || '-' }}
                      </td>
                      <td>
                        {{ getPaymentMethodLabel(item.method) }}
                      </td>
                      <td>
                        <span :class="getStatusBadgeClass(getInvoicePaymentStatus(item))">
                          {{ translateStatus(getInvoicePaymentStatus(item)) }}
                        </span>
                      </td>
                      <td>S/ {{ Number(item.amount).toFixed(2) }}</td>
                    </tr>
                    <tr class="fw-medium">
                      <td colspan="3">{{ paymentTotalLabel }}</td>
                      <td class="text-nowrap">
                        S/ {{ invoice ? Number(invoice.totalAmount).toFixed(2) : '0.00' }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="modal-actions">
                <button class="btn btn-out-dark-cd" @click="invoiceStore.closeModal">Cerrar</button>
                <button
                  class="btn btn-out-secondary-cd"
                  :disabled="downloadGuard.disabled"
                  title="Descargar PDF ticket"
                  aria-label="Descargar PDF ticket"
                  @click="submitDownloadInvoicePdf('ticket')"
                >
                  <span class="las la-file-pdf la-fw me-1" aria-hidden="true"></span>Ticket
                </button>
                <button
                  class="btn btn-out-secondary-cd"
                  :disabled="downloadGuard.disabled"
                  title="Descargar PDF A4"
                  aria-label="Descargar PDF A4"
                  @click="submitDownloadInvoicePdf('a4')"
                >
                  <span class="las la-file-pdf la-fw me-1" aria-hidden="true"></span>A4
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>
