<script setup lang="ts">
// imports
import type { InvoiceListItem } from '~/composables/useInvoice'
import type { InvoiceSeriesItem } from '~/composables/useInvoiceSeries'

// props & emits
const props = defineProps<{ invoice: InvoiceListItem | null }>()
const emit = defineEmits<{ close: []; submitted: [] }>()

// composables
const { createInvoiceAdjustment } = useInvoice()
const { getInvoiceSeries } = useInvoiceSeries()
const { success, error } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const submitGuard = useSubmitGuard({ idempotent: true })

// data
const type = ref<'credit_note' | 'void_request'>('credit_note')
const reasonCode = ref('01')
const reason = ref('')
const notDeliveredConfirmation = ref(false)
const financialEffect = ref<'none' | 'reverse_payment'>('reverse_payment')
const adjustmentSeries = ref<InvoiceSeriesItem[]>([])
const adjustmentSeriesLoading = ref(false)
const invoiceSeriesId = ref<string | null>(null)

const creditReasons = [
  { value: '01', label: '01 · Anulación de la operación' },
  { value: '02', label: '02 · Corrección de RUC' },
  { value: '03', label: '03 · Corrección de descripción' },
]

// functions
const loadAdjustmentSeries = async () => {
  if (!props.invoice?.fiscalEmitterId) return
  adjustmentSeriesLoading.value = true
  try {
    const response = await getInvoiceSeries(props.invoice.fiscalEmitterId)
    if (response.success) adjustmentSeries.value = response.invoiceSeries
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudieron cargar las series del ajuste'))
  } finally {
    adjustmentSeriesLoading.value = false
  }
}

const shouldKeepIdempotencyKey = (caughtError: any) => {
  const status = caughtError?.response?.status
  const code = caughtError?.data?.code || caughtError?.response?._data?.code
  return !status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS'
}

// computed
const canSubmit = computed(
  () =>
    Boolean(reason.value.trim()) &&
    Boolean(invoiceSeriesId.value) &&
    (type.value !== 'void_request' || notDeliveredConfirmation.value),
)
const selectedDocumentType = computed(() =>
  type.value === 'credit_note' ? '07' : props.invoice?.sunatDocumentType === '01' ? 'RA' : 'RC',
)
const availableAdjustmentSeries = computed(() => {
  const prefix =
    type.value === 'credit_note'
      ? props.invoice?.sunatDocumentType === '01'
        ? 'FC'
        : 'BC'
      : selectedDocumentType.value
  return adjustmentSeries.value.filter(
    (item) =>
      item.isActive &&
      item.documentType === selectedDocumentType.value &&
      item.series.startsWith(prefix),
  )
})

// watchers
watch(
  () => props.invoice?.id,
  () => {
    type.value = 'credit_note'
    reasonCode.value = '01'
    reason.value = ''
    notDeliveredConfirmation.value = false
    financialEffect.value = 'reverse_payment'
    invoiceSeriesId.value = null
    adjustmentSeries.value = []
    loadAdjustmentSeries()
  },
)

watch(type, () => {
  invoiceSeriesId.value = null
})

watch(availableAdjustmentSeries, (series) => {
  const onlySeries = series[0]
  if (series.length === 1 && onlySeries) {
    invoiceSeriesId.value = onlySeries.id
    return
  }

  if (!series.some((item) => item.id === invoiceSeriesId.value)) {
    invoiceSeriesId.value = null
  }
})

const submitInvoiceAdjustment = async () => {
  if (!props.invoice || !canSubmit.value) return
  try {
    await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
      try {
        const response = await createInvoiceAdjustment(
          props.invoice!.id,
          {
            type: type.value,
            invoiceSeriesId: invoiceSeriesId.value!,
            reasonCode: type.value === 'credit_note' ? reasonCode.value : undefined,
            reason: reason.value.trim(),
            financialEffect: 'reverse_payment',
            notDeliveredConfirmation:
              type.value === 'void_request' ? notDeliveredConfirmation.value : undefined,
          },
          { idempotencyKey },
        )
        if (response.success) {
          success(
            type.value === 'credit_note'
              ? 'Nota de crédito en cola para SUNAT'
              : 'Comunicación de baja en cola para SUNAT',
          )
          emit('submitted')
          emit('close')
        }
      } catch (caughtError) {
        if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
        throw caughtError
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo registrar el ajuste'))
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="invoice"
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adjustment-title"
      @click.self="emit('close')"
    >
      <div class="modal-dialog modal-dialog-centered modal-lg">
        <div class="modal-content">
          <div class="modal-body">
            <div class="modal-head">
              <div>
                <h2 id="adjustment-title" class="modal-title">Ajuste electrónico SUNAT</h2>
                <p class="card-subtitle mb-0">{{ invoice.documentNumber }}</p>
              </div>
              <button
                type="button"
                class="btn-close"
                aria-label="Cerrar"
                @click="emit('close')"
              ></button>
            </div>

            <div class="alert alert-warning mb-3">
              Este proceso registrará la devolución en caja.
            </div>
            <fieldset class="adjustment-choice-grid">
              <legend class="visually-hidden">Tipo de ajuste</legend>
              <label :class="['adjustment-choice-card', { active: type === 'credit_note' }]">
                <input
                  v-model="type"
                  class="form-check-input mt-1"
                  type="radio"
                  value="credit_note"
                />
                <span
                  ><strong>Nota de crédito</strong
                  ><small>Para un comprobante entregado al cliente.</small></span
                >
              </label>
              <label class="form-label form-label-required" :class="['adjustment-choice-card', { active: type === 'void_request' }]">
                <input
                  v-model="type"
                  class="form-check-input mt-1"
                  type="radio"
                  value="void_request"
                />
                <span
                  ><strong>Comunicar baja</strong
                  ><small>Solo si nunca fue entregado al cliente.</small></span
                >
              </label>
            </fieldset>

            <div class="row gx-3">
              <div v-if="type === 'credit_note'" class="col-md-6 mt-3">
                <label class="form-label" for="credit-reason">Motivo SUNAT</label>
                <select id="credit-reason" v-model="reasonCode" class="form-select">
                  <option v-for="item in creditReasons" :key="item.value" :value="item.value">
                    {{ item.label }}
                  </option>
                </select>
              </div>
              <div class="col-12 col-md-6 mt-3">
                <label class="form-label form-label-required" for="adjustment-series"
                  >Serie del ajuste</label
                >
                <select
                  id="adjustment-series"
                  v-model="invoiceSeriesId"
                  class="form-select"
                  :disabled="adjustmentSeriesLoading"
                >
                  <option :value="null">
                    {{ adjustmentSeriesLoading ? 'Cargando series…' : 'Selecciona una serie' }}
                  </option>
                  <option v-for="item in availableAdjustmentSeries" :key="item.id" :value="item.id">
                    {{ item.series }} · siguiente {{ item.nextCorrelative }}
                  </option>
                </select>
                <div
                  v-if="!adjustmentSeriesLoading && availableAdjustmentSeries.length === 0"
                  class="cd-inline-message cd-inline-message-warning"
                >
                  No hay una serie activa configurada para este tipo de ajuste y emisor. Registra
                  una serie
                  {{
                    selectedDocumentType === '07'
                      ? invoice.sunatDocumentType === '01'
                        ? 'FCxx'
                        : 'BCxx'
                      : selectedDocumentType
                  }}
                  desde Configuración fiscal.
                </div>
              </div>
            </div>
            <div class="mt-3">
              <label class="form-label form-label-required" for="adjustment-reason">Sustento</label>
              <textarea
                id="adjustment-reason"
                v-model="reason"
                class="form-control"
                rows="3"
                maxlength="500"
                placeholder="Describe claramente el motivo"
              ></textarea>
            </div>
            <label
              v-if="type === 'void_request'"
              class="alert alert-warning d-flex align-items-start gap-2 mt-3 mb-0"
            >
              <input
                v-model="notDeliveredConfirmation"
                class="form-check-input flex-shrink-0 mt-1"
                type="checkbox"
              />
              <span>Confirmo que el comprobante no fue entregado ni otorgado al cliente.</span>
            </label>
            <p class="financial-note mt-3 mb-0">
              Se revertirá S/ {{ Number(invoice.totalAmount).toFixed(2) }} en caja.
            </p>

            <div class="modal-actions">
              <button
                type="button"
                class="btn btn-out-dark-cd"
                :disabled="submitGuard.disabled"
                @click="emit('close')"
              >
                Cancelar
              </button>
              <button
                type="button"
                class="btn btn-primary-cd"
                :disabled="!canSubmit || submitGuard.disabled"
                @click="submitInvoiceAdjustment"
              >
                {{ submitGuard.disabled ? 'Registrando…' : 'Registrar y enviar' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.adjustment-choice-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
  padding: 0;
  border: 0;
}

.adjustment-choice-card {
  display: flex;
  gap: 0.65rem;
  padding: 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: var(--field-radius);
  cursor: pointer;
}

.adjustment-choice-card.active {
  border-color: var(--color-primary);
  background: var(--color-accent);
}

.adjustment-choice-card span {
  display: grid;
  gap: 0.2rem;
}

.adjustment-choice-card small {
  color: var(--color-text-muted);
  line-height: 1.3;
}

.financial-note {
  color: var(--color-error);
  font-weight: 600;
}

@media (min-width: 768px) {
  .adjustment-choice-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
