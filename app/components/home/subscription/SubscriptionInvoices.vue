<script setup lang="ts">
// imports
import type {
  SubscriptionInvoiceAdjustmentItem,
  SubscriptionInvoiceItem,
} from '~/types/subscription'

// props & emits
defineProps<{
  documentDisabled: boolean
  invoices: SubscriptionInvoiceItem[]
  pdfDisabled: boolean
}>()

defineEmits<{
  downloadAdjustmentDocument: [
    invoice: SubscriptionInvoiceItem,
    adjustment: SubscriptionInvoiceAdjustmentItem,
    document: 'xml' | 'cdr',
  ]
  downloadDocument: [invoice: SubscriptionInvoiceItem, document: 'xml' | 'cdr']
  downloadPdf: [invoice: SubscriptionInvoiceItem]
}>()

// composables
const { getStatusBadgeClass, translateStatus } = useUiLabels()
const { formatCurrency } = useCurrencyFormatter()
</script>

<template>
  <div class="card subscription-table-card">
    <div class="card-body">
      <div class="card-head">
        <div><h2 class="card-title">Facturas</h2></div>
      </div>
      <div class="table-responsive">
        <table class="table table-sm table-bordered cd-data-table subscription-table">
          <thead>
            <tr>
              <th>Factura</th>
              <th>Estado</th>
              <th>Electrónico</th>
              <th>Monto</th>
              <th>Vence</th>
              <th class="table-actions">ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="invoice in invoices" :key="invoice.id">
              <td>{{ invoice.invoiceNumber }}</td>
              <td>
                <span :class="getStatusBadgeClass(invoice.status)">
                  {{ translateStatus(invoice.status) }}
                </span>
              </td>
              <td>
                <span :class="getStatusBadgeClass(invoice.electronicStatus)">
                  {{ translateStatus(invoice.electronicStatus) }}
                </span>
              </td>
              <td>{{ formatCurrency(invoice.totalAmount, invoice.currency) }}</td>
              <td>{{ invoice.dueDate }}</td>
              <td class="table-actions">
                <!-- <div class="d-flex flex-wrap justify-content-center"> -->
                  <button
                    class="btn btn-sm btn-out-dark-cd"
                    type="button"
                    :disabled="pdfDisabled"
                    title="Descargar PDF"
                    aria-label="Descargar PDF"
                    @click="$emit('downloadPdf', invoice)"
                  >
                    <i class="las la-file-pdf" aria-hidden="true"></i>
                  </button>
                  <button
                    class="btn btn-sm btn-out-dark-cd"
                    type="button"
                    :disabled="documentDisabled || !invoice.hasXml"
                    title="Descargar XML"
                    @click="$emit('downloadDocument', invoice, 'xml')"
                  >
                    XML
                  </button>
                  <button
                    class="btn btn-sm btn-out-dark-cd"
                    type="button"
                    :disabled="documentDisabled || !invoice.hasCdr"
                    title="Descargar CDR"
                    @click="$emit('downloadDocument', invoice, 'cdr')"
                  >
                    CDR
                  </button>
                <!-- </div> -->
                <div
                  v-for="adjustment in invoice.adjustments"
                  :key="adjustment.id"
                  class="subscription-adjustment"
                >
                  <span>
                    {{ adjustment.documentType === '07' ? 'Nota de crédito' : 'Nota de débito' }}:
                    {{ adjustment.documentNumber }}
                  </span>
                  <span :class="getStatusBadgeClass(adjustment.electronicStatus)">
                    {{ translateStatus(adjustment.electronicStatus) }}
                  </span>
                  <button
                    class="btn btn-sm btn-out-dark-cd"
                    type="button"
                    :disabled="documentDisabled || !adjustment.hasXml"
                    title="Descargar XML de la nota"
                    @click="$emit('downloadAdjustmentDocument', invoice, adjustment, 'xml')"
                  >
                    XML
                  </button>
                  <button
                    class="btn btn-sm btn-out-dark-cd"
                    type="button"
                    :disabled="documentDisabled || !adjustment.hasCdr"
                    title="Descargar CDR de la nota"
                    @click="$emit('downloadAdjustmentDocument', invoice, adjustment, 'cdr')"
                  >
                    CDR
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="invoices.length === 0">
              <td colspan="6" class="text-center text-muted py-3">Sin facturas registradas</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.subscription-table-card {
  overflow: hidden;
}

.subscription-table th,
.subscription-table td {
  vertical-align: middle;
}

.subscription-table tbody tr:hover {
  background: var(--color-surface);
}

.subscription-adjustment {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  margin-top: 0.4rem;
  font-size: 0.75rem;
}
</style>
