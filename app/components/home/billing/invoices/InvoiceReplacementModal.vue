<script setup lang="ts">
// imports
import type { InvoiceListItem } from '~/composables/useInvoice'

// props & emits
const props = defineProps<{ invoice: InvoiceListItem | null }>()
const emit = defineEmits<{ close: []; submitted: [] }>()

// composables
const { createInvoiceReplacement } = useInvoice()
const { success, error } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const submitGuard = useSubmitGuard({ idempotent: true })

// functions
const shouldKeepIdempotencyKey = (caughtError: any) => {
  const status = caughtError?.response?.status
  const code = caughtError?.data?.code || caughtError?.response?._data?.code
  return !status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS'
}

const submitInvoiceReplacement = async () => {
  if (!props.invoice) return
  try {
    await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
      try {
        const response = await createInvoiceReplacement(props.invoice!.id, { idempotencyKey })
        if (response.success) {
          success(`Comprobante ${response.invoice.documentNumber} creado y en cola para SUNAT`)
          emit('submitted')
          emit('close')
        }
      } catch (caughtError) {
        if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
        throw caughtError
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo reemitir el comprobante'))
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
      aria-labelledby="replacement-title"
      @click.self="emit('close')"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-body">
            <div class="modal-head">
              <div>
                <span class="eyebrow">Reemisión sin nuevo cobro</span>
                <h2 id="replacement-title" class="modal-title">Reemplazar {{ invoice.documentNumber }}</h2>
              </div>
              <button type="button" class="btn-close" aria-label="Cerrar" @click="emit('close')"></button>
            </div>
            <p>Se generará un comprobante con nuevo correlativo y los mismos datos fiscales del original.</p>
            <ul class="replacement-checks">
              <li>No se creará otro pago.</li>
              <li>No se registrará otro ingreso en caja.</li>
              <li>El nuevo comprobante quedará vinculado al original y a sus pagos.</li>
            </ul>
            <div class="alert alert-info mb-0">
              La nueva emisión será enviada al entorno SUNAT configurado para el emisor mediante la cola de facturación.
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-out-dark-cd" :disabled="submitGuard.disabled" @click="emit('close')">Cancelar</button>
              <button type="button" class="btn btn-primary-cd" :disabled="submitGuard.disabled" @click="submitInvoiceReplacement">
                {{ submitGuard.disabled ? 'Creando…' : 'Crear comprobante reemplazante' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.eyebrow {
  display: block;
  margin-bottom: 0.2rem;
  color: var(--color-text-muted);
  font-size: var(--font-size-helper);
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.replacement-checks {
  display: grid;
  gap: 0.45rem;
  padding-left: 1.2rem;
  margin: 1rem 0;
}
</style>
