<script setup lang="ts">
// imports
import type { ChargePaymentUI } from '~/types/charge'
import type { PaymentMethod } from '~/types/cash'

// props & emits
defineProps<{
  calculateTaxTotals: () => Promise<void>
  canAddPayment: boolean
  canSubmit: boolean
  paidAmount: number
  isElectronicDocument: boolean
  previewLoading: boolean
  remainingAmount: number
  hasValidPayments: boolean
  submitDirectBilling: () => Promise<void>
  submitGuardDisabled: boolean
  taxPreview: { taxAmount: number; totalAmount: number } | null
}>()

const payments = defineModel<ChargePaymentUI[]>('payments', { required: true })

const paymentMethods: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Efectivo' },
  { value: 'card', label: 'Tarjeta' },
  { value: 'transfer', label: 'Transferencia' },
  { value: 'yape', label: 'Yape' },
  { value: 'plin', label: 'Plin' },
]

const paymentKeys = new WeakMap<object, number>()
let nextPaymentKey = 0

// functions
const getChargePaymentKey = (payment: ChargePaymentUI) => {
  const currentKey = paymentKeys.get(payment)
  if (currentKey !== undefined) return currentKey

  const nextKey = nextPaymentKey++
  paymentKeys.set(payment, nextKey)
  return nextKey
}

const addPayment = () => payments.value.push({ method: 'cash', amount: 0 })

const removePayment = (index: number) => {
  if (payments.value.length > 1) payments.value.splice(index, 1)
}
</script>

<template>
  <div>
    <div class="card-head">
      <div>
        <h2 class="card-title">Medios de pago</h2>
      </div>
      <button
        type="button"
        class="btn btn-sm btn-out-secondary-cd"
        :disabled="!canAddPayment || submitGuardDisabled"
        @click="addPayment"
      >
        <span class="las la-plus me-1" aria-hidden="true"></span>
        Agregar medio
      </button>
    </div>

    <div
      v-for="(payment, index) in payments"
      :key="getChargePaymentKey(payment)"
      class="row gx-3 align-items-end mb-3"
    >
      <div class="col-md-5">
        <label v-if="index === 0" class="form-label form-label-required">Medio de pago</label>
        <select v-model="payment.method" class="form-select">
          <option v-for="method in paymentMethods" :key="method.value" :value="method.value">
            {{ method.label }}
          </option>
        </select>
      </div>
      <div class="col-md-5 mt-3 mt-md-0">
        <label v-if="index === 0" class="form-label form-label-required">Importe</label>
        <input
          v-model.number="payment.amount"
          type="number"
          min="0.01"
          step="0.01"
          class="form-control"
        />
      </div>
      <div class="col-md-2 mt-3 mt-md-0">
        <button
          type="button"
          class="btn btn-out-error-cd"
          :aria-label="`Quitar medio de pago ${index + 1}`"
          :title="`Quitar medio de pago ${index + 1}`"
          :disabled="payments.length === 1"
          @click="removePayment(index)"
        >
          <span class="las la-ban" aria-hidden="true"></span>
        </button>
      </div>
    </div>

    <div
      class="cd-inline-message"
      :class="hasValidPayments ? 'text-success-cd' : 'cd-inline-message-error'"
    >
      Pagado: S/ {{ paidAmount.toFixed(2) }} · Diferencia: S/ {{ remainingAmount.toFixed(2) }}
    </div>

    <div class="card-actions">
      <div
        v-if="isElectronicDocument && taxPreview"
        class="alert alert-info d-flex flex-wrap align-items-center gap-3 mb-0 me-auto py-2 px-3"
        role="status"
        aria-live="polite"
      >
        <span class="fw-semibold">Totales fiscales</span>
        <span
          >IGV: <strong>S/ {{ taxPreview.taxAmount.toFixed(2) }}</strong></span
        >
        <span
          >Total: <strong>S/ {{ taxPreview.totalAmount.toFixed(2) }}</strong></span
        >
      </div>
      <button
        v-if="isElectronicDocument"
        type="button"
        class="btn btn-out-secondary-cd"
        :disabled="previewLoading"
        @click="calculateTaxTotals"
      >
        <span class="las la-calculator me-1" aria-hidden="true"></span
        >{{ previewLoading ? 'Calculando...' : 'Calcular totales' }}
      </button>
      <button
        type="button"
        class="btn btn-primary-cd"
        :disabled="!canSubmit || submitGuardDisabled"
        @click="submitDirectBilling"
      >
        <span class="las la-file-invoice me-1" aria-hidden="true"></span
        >{{ submitGuardDisabled ? 'Registrando...' : 'Registrar venta' }}
      </button>
    </div>
  </div>
</template>
