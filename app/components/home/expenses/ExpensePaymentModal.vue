<script setup lang="ts">
// imports
import type { Expense } from '~/types/expense'

// props & emits
const props = defineProps<{ expense: Expense }>()
const emit = defineEmits<{
  close: []
  paid: []
}>()

// composables
const { payExpense } = useExpense()
const { formatDate } = useDate()
const { success, error } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const submitGuard = useSubmitGuard({ idempotent: true })

// data
const payment = reactive({ date: formatDate(), amount: '', method: 'cash', notes: '' })

// functions
const resetPayment = () => {
  payment.date = formatDate()
  payment.amount = props.expense.balance.toFixed(2)
  payment.method = 'cash'
  payment.notes = ''
}

const shouldKeepIdempotencyKey = (caughtError: any) => {
  const status = caughtError?.response?.status
  const code = caughtError?.data?.code || caughtError?.response?._data?.code
  return !status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS'
}

const closeModal = () => {
  if (submitGuard.disabled) return
  emit('close')
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)

const submitPayment = async () => {
  await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
    const numericAmount = Number(payment.amount)
    if (!payment.date) return error('La fecha del pago es obligatoria')
    if (!payment.method) return error('El método de pago es obligatorio')
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return error('El monto del pago debe ser mayor que 0')
    }

    try {
      const response = await payExpense(props.expense.id, { ...payment }, { idempotencyKey })
      if (response.success) {
        success('Pago de gasto registrado')
        emit('paid')
      }
    } catch (caughtError) {
      if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
      error(getRequestErrorMessage(caughtError, 'No se pudo registrar el pago'))
    }
  })
}

// watchers
watch(() => props.expense.id, resetPayment, { immediate: true })
</script>

<template>
  <Teleport to="body">
    <div
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-payment-title"
      @click.self="closeModal"
      @keydown.esc="closeModal"
    >
      <Transition enter-active-class="modal-enter" appear>
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <form class="modal-body" @submit.prevent="submitPayment">
              <div class="modal-head">
                <div>
                  <h2 id="expense-payment-title" class="modal-title">Registrar pago</h2>
                  <p class="card-subtitle mb-0">
                    {{ props.expense.description }} · Saldo pendiente: {{ formatCurrency(props.expense.balance) }}
                  </p>
                </div>
                <button
                  type="button"
                  class="btn-close"
                  aria-label="Cerrar"
                  :disabled="submitGuard.disabled"
                  @click="closeModal"
                ></button>
              </div>

              <div class="row gx-3">
                <div class="col-md-6">
                  <label class="form-label form-label-required" for="expense-payment-date">Fecha</label>
                  <input id="expense-payment-date" v-model="payment.date" type="date" class="form-control" required />
                </div>
                <div class="col-md-6 mt-3 mt-md-0">
                  <label class="form-label form-label-required" for="expense-payment-amount">Monto</label>
                  <input
                    id="expense-payment-amount"
                    v-model="payment.amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    class="form-control"
                    required
                  />
                </div>
              </div>
              <div class="row gx-3">
                <div class="col-md-6 mt-3">
                  <label class="form-label form-label-required" for="expense-payment-method">Método</label>
                  <select id="expense-payment-method" v-model="payment.method" class="form-select" required>
                    <option value="cash">Efectivo</option>
                    <option value="card">Tarjeta</option>
                    <option value="transfer">Transferencia</option>
                    <option value="yape">Yape</option>
                    <option value="plin">Plin</option>
                  </select>
                </div>
                <div class="col-md-6 mt-3">
                  <label class="form-label" for="expense-payment-notes">Nota</label>
                  <input id="expense-payment-notes" v-model="payment.notes" class="form-control" />
                </div>
              </div>

              <div class="modal-actions">
                <button type="button" class="btn btn-out-dark-cd" :disabled="submitGuard.disabled" @click="closeModal">
                  Cancelar
                </button>
                <button type="submit" class="btn btn-primary-cd" :disabled="!payment.amount || submitGuard.disabled">
                  {{ submitGuard.disabled ? 'Registrando…' : 'Registrar pago desde caja' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>
