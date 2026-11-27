<script setup lang="ts">
// imports
import {
  BILLING_DOCUMENT_TYPE_VALUES,
  BILLING_RECIPIENT_DOCUMENT_OPTIONS,
  BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES,
} from '~/constants/billing'
import type {
  InvoiceDocumentType,
} from '~/types/billing'

type DocumentTypeOption = {
  value: InvoiceDocumentType
  label: string
  enabled: boolean
  help: string
}

type BillingRecipient = {
  documentType: string
  documentNumber: string
  legalName: string
  email: string
}

type InvoiceSeriesOption = {
  value: string
  label: string
}

type FiscalEmitterOption = {
  value: string
  label: string
}

// props & emits
withDefaults(
  defineProps<{
    billingRecipient: BillingRecipient
    billingRecipientDocumentNumberValidationMessage: string
    billingRecipientDocumentTypeValidationMessage: string
    billingRecipientLegalNameValidationMessage: string
    billingRecipientTitle: string
    canReadBillingSeries: boolean
    date: string
    documentTypeOptions: DocumentTypeOption[]
    invoiceSeriesId: string | null
    invoiceSeriesLabel: string | null
    invoiceSeriesOptions?: InvoiceSeriesOption[]
    fiscalEmitterOptions?: FiscalEmitterOption[]
    lookupBillingRecipientRuc: () => Promise<void>
    rucLookupLoading: boolean
    selectedDocumentTypeHelp: string
    showBillingRecipientForInternal?: boolean
  }>(),
  {
    showBillingRecipientForInternal: false,
    invoiceSeriesOptions: () => [],
    fiscalEmitterOptions: () => [],
  },
)

// composables

const selectedDocumentType = defineModel<InvoiceDocumentType>('selectedDocumentType', {
  required: true,
})
const invoiceSeriesId = defineModel<string | null>('invoiceSeriesId', {
  required: true,
})
const fiscalEmitterId = defineModel<string | null>('fiscalEmitterId', {
  required: true,
})

// computed
</script>

<template>
  <div class="billing-document-row">
    <div
      :class="[
        'col-12',
        {
          'col-md-8':
            showBillingRecipientForInternal ||
            selectedDocumentType !== BILLING_DOCUMENT_TYPE_VALUES.internalTicket,
        },
      ]"
    >
      <div class="card card-form h-100">
        <div class="card-body">
          <div class="card-head">
            <div>
              <h2 class="card-title">Datos del comprobante</h2>
            </div>
          </div>
          <div class="row gx-3">
            <div class="col-12">
              <label class="form-label" for="billing-date">Fecha</label>
              <input id="billing-date" type="date" class="form-control" disabled :value="date" />
            </div>
          </div>

          <div class="mt-3">
            <label class="form-label form-label-required" for="fiscal-emitter-id"
              >Emisor fiscal</label
            >
            <select
              id="fiscal-emitter-id"
              class="form-select"
              v-model="fiscalEmitterId"
              :disabled="!canReadBillingSeries || fiscalEmitterOptions.length === 0"
            >
              <option :value="null">Selecciona un emisor fiscal</option>
              <option
                v-for="option in fiscalEmitterOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
            <div v-if="!canReadBillingSeries" class="cd-inline-message cd-inline-message-error">
              Tu usuario no puede consultar emisores fiscales.
            </div>
            <div
              v-else-if="fiscalEmitterOptions.length === 0"
              class="cd-inline-message cd-inline-message-muted"
            >
              No hay emisores fiscales disponibles para tu usuario.
            </div>
          </div>

          <div class="row gx-3">
            <div class="col-md-4 mt-3">
              <label class="form-label form-label-required" for="document-type-id"
                >Tipo de comprobante</label
              >
              <select id="document-type-id" class="form-select" v-model="selectedDocumentType">
                <option
                  v-for="option in documentTypeOptions"
                  :key="option.value"
                  :value="option.value"
                  :disabled="!option.enabled"
                >
                  {{ option.label }}
                </option>
              </select>
              <div class="form-text">{{ selectedDocumentTypeHelp }}</div>
            </div>
            <div class="col-md-8 mt-3">
              <label class="form-label form-label-required" for="invoice-series-id"
                >Serie activa</label
              >
              <select
                v-if="invoiceSeriesOptions.length > 0"
                id="invoice-series-id"
                class="form-select"
                v-model="invoiceSeriesId"
              >
                <option
                  v-for="option in invoiceSeriesOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </option>
              </select>
              <input
                v-else
                id="invoice-series-id"
                type="text"
                class="form-control"
                disabled
                :value="invoiceSeriesLabel"
              />
              <div v-if="!invoiceSeriesId" class="cd-inline-message cd-inline-message-error">
                {{
                  canReadBillingSeries
                    ? 'No hay serie activa para este tipo. Configúrala en Negocio, sección Comprobantes.'
                    : 'Tu usuario no puede consultar series activas.'
                }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div
      v-if="
        showBillingRecipientForInternal ||
        selectedDocumentType !== BILLING_DOCUMENT_TYPE_VALUES.internalTicket
      "
      class="col-12 col-md-4 billing-document-recipient-col"
    >
      <div class="card card-form h-100">
        <div class="card-body">
          <div class="card-head">
            <div>
              <h2 class="card-title">
                {{
                  selectedDocumentType === BILLING_DOCUMENT_TYPE_VALUES.internalTicket
                    ? 'Datos del cliente (opcional)'
                    : billingRecipientTitle
                }}
              </h2>
            </div>
          </div>
          <div class="row gx-3">
            <div class="col-12">
              <label
                class="form-label"
                for="billing-recipient-document-type"
                :class="{
                  'form-label-required':
                    selectedDocumentType !== BILLING_DOCUMENT_TYPE_VALUES.internalTicket,
                }"
                >Tipo</label
              >
              <select
                id="billing-recipient-document-type"
                class="form-select"
                v-model="billingRecipient.documentType"
              >
                <option
                  v-for="option in BILLING_RECIPIENT_DOCUMENT_OPTIONS"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </option>
              </select>
              <div
                v-if="billingRecipientDocumentTypeValidationMessage"
                class="cd-inline-message cd-inline-message-error"
              >
                {{ billingRecipientDocumentTypeValidationMessage }}
              </div>
            </div>
          </div>
          <div class="row">
            <div class="col-12 mt-3">
              <label
                class="form-label"
                for="billing-recipient-document-number"
                :class="{
                  'form-label-required':
                    selectedDocumentType !== BILLING_DOCUMENT_TYPE_VALUES.internalTicket,
                }"
                >Número</label
              >
              <div class="input-group">
                <input
                  id="billing-recipient-document-number"
                  class="form-control"
                  type="text"
                  inputmode="numeric"
                  :placeholder="
                    selectedDocumentType === BILLING_DOCUMENT_TYPE_VALUES.electronicInvoice
                      ? 'RUC de 11 dígitos'
                      : 'Documento'
                  "
                  v-model="billingRecipient.documentNumber"
                />
                <button
                  v-if="
                    billingRecipient.documentType === BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.ruc
                  "
                  type="button"
                  class="btn btn-secondary-cd"
                  title="Consultar RUC"
                  aria-label="Consultar RUC"
                  :disabled="rucLookupLoading"
                  @click="lookupBillingRecipientRuc"
                >
                  <i
                    aria-hidden="true"
                    :class="rucLookupLoading ? 'las la-circle-notch la-spin' : 'las la-search'"
                  ></i>
                </button>
              </div>
              <div
                v-if="billingRecipientDocumentNumberValidationMessage"
                class="cd-inline-message cd-inline-message-error"
              >
                {{ billingRecipientDocumentNumberValidationMessage }}
              </div>
            </div>
          </div>
          <div class="row gx-3">
            <div class="col-12 mt-3">
              <label
                class="form-label"
                for="billing-recipient-legal-name"
                :class="{
                  'form-label-required':
                    selectedDocumentType !== BILLING_DOCUMENT_TYPE_VALUES.internalTicket,
                }"
                >Nombre o razón social</label
              >
              <input
                id="billing-recipient-legal-name"
                class="form-control"
                type="text"
                :placeholder="
                  selectedDocumentType === BILLING_DOCUMENT_TYPE_VALUES.electronicInvoice
                    ? 'Razón social'
                    : 'Nombre o razón social'
                "
                v-model="billingRecipient.legalName"
              />
              <div
                v-if="billingRecipientLegalNameValidationMessage"
                class="cd-inline-message cd-inline-message-error"
              >
                {{ billingRecipientLegalNameValidationMessage }}
              </div>
            </div>
          </div>
          <div class="row">
            <div class="col-12 mt-3">
              <label class="form-label" for="billing-recipient-email">Correo electrónico</label>
              <input
                id="billing-recipient-email"
                class="form-control"
                type="email"
                placeholder="Correo del receptor (opcional)"
                v-model="billingRecipient.email"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.billing-document-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--section-stack-gap);
}

.billing-document-row > [class*='col-'] {
  width: 100%;
}

@media (min-width: 768px) {
  .billing-document-row {
    gap: var(--section-stack-gap-lg);
  }

  .billing-document-row:has(> .billing-document-recipient-col) {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  }
}
</style>
