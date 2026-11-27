<script setup lang="ts">
// imports
import type { PublicInvoiceLookupResult } from '~/composables/usePublicInvoiceLookup'
import type { InvoicePdfFormat } from '~/composables/useInvoicePdf'
import { buildInvoicePdfFilename } from '~/utils/invoicePdfFilename'

definePageMeta({
  layout: false,
})

const config = useRuntimeConfig()
useHead({
  link: [
    {
      rel: 'stylesheet',
      href: `${config.app.baseURL}line-awesome-1.3.0/1.3.0/css/line-awesome.min.css`,
    },
  ],
})

// composables
const route = useRoute()
// data
const form = reactive({
  documentNumber: '',
  invoiceNumber: '',
  issueDate: '',
  totalAmount: '',
})
const isSearching = ref(false)
const isDownloadingPdf = ref(false)
const downloadingDocument = ref<'xml' | 'cdr' | null>(null)
const result = ref<PublicInvoiceLookupResult | null>(null)

const cleanInvoiceNumber = computed(() => result.value?.invoice.code.replace(/\s+/g, '') || '')

// functions
const lookup = async () => {
  if (!businessSlug.value) return

  isSearching.value = true
  result.value = null

  try {
    result.value = await lookupInvoice(businessSlug.value, {
      documentNumber: form.documentNumber,
      invoiceNumber: form.invoiceNumber,
      issueDate: form.issueDate || undefined,
      totalAmount: form.totalAmount || undefined,
    })
    success('Comprobante encontrado')
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No encontramos un comprobante con esos datos'))
  } finally {
    isSearching.value = false
  }
}

const downloadPdf = async (format: InvoicePdfFormat = 'ticket') => {
  if (!result.value) return

  isDownloadingPdf.value = true
  try {
    await generateInvoicePdf(
      {
        ...result.value.invoice,
        dateLabel: formatDate(result.value.invoice.dateLabel, 'DD-MM-YYYY'),
      },
      buildInvoicePdfFilename(cleanInvoiceNumber.value, format),
      { business: result.value.business, format },
    )
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo generar el PDF'))
  } finally {
    isDownloadingPdf.value = false
  }
}

const downloadDocument = async (document: 'xml' | 'cdr') => {
  if (!result.value) return

  downloadingDocument.value = document
  try {
    await downloadElectronicDocument(
      businessSlug.value,
      result.value.token,
      document,
      cleanInvoiceNumber.value,
    )
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo descargar el documento electrónico'))
  } finally {
    downloadingDocument.value = null
  }
}
// computed
const businessSlug = computed(() => String(route.params.slug || '').trim())
const { lookupInvoice, downloadElectronicDocument } = usePublicInvoiceLookup()
const { generateInvoicePdf } = useInvoicePdf()
const { formatDate } = useDate()
const { getRequestErrorMessage } = useRequestFeedback()
const { error, success } = useToast()
const { translateStatus } = useUiLabels()

</script>

<template>
  <main class="public-invoice-page">
    <section class="public-invoice-shell">
      <div class="public-invoice-header">
        <div class="public-invoice-topbar">
          <NuxtLink class="public-invoice-brand" :to="`/b/${businessSlug}/login`" aria-label="Sistema de ventas, ir al inicio de sesión">
            <span class="public-invoice-logo">Sistema de ventas</span>
          </NuxtLink>
          <span class="public-invoice-portal"><i class="las la-file-invoice me-1" aria-hidden="true"></i>Portal de comprobantes</span>
        </div>

        <div class="public-invoice-intro">
          <span class="public-invoice-kicker">Consulta en línea</span>
          <h1>Encuentra tu comprobante</h1>
          <p>Completa los datos solicitados para consultar y descargar tu comprobante electrónico.</p>
        </div>
      </div>

      <div class="public-invoice-grid">
        <form class="public-invoice-panel public-invoice-form" @submit.prevent="lookup">
          <div class="public-invoice-panel-heading">
            <span class="public-invoice-step">1</span>
            <div>
              <h2>Datos de búsqueda</h2>
              <p>Usa la información que aparece en tu comprobante.</p>
            </div>
          </div>

          <div class="public-invoice-field">
            <label class="form-label form-label-required" for="document-number">Documento del cliente</label>
            <div class="public-invoice-input-wrap">
              <i class="las la-id-card public-invoice-input-icon" aria-hidden="true"></i>
              <input id="document-number" v-model.trim="form.documentNumber" class="form-control" autocomplete="off" placeholder="DNI, RUC o documento" required />
            </div>
          </div>

          <div class="public-invoice-field">
            <label class="form-label form-label-required" for="invoice-number">Número de comprobante</label>
            <div class="public-invoice-input-wrap">
              <i class="las la-receipt public-invoice-input-icon" aria-hidden="true"></i>
              <input id="invoice-number" v-model.trim="form.invoiceNumber" class="form-control" placeholder="B001-00000001" autocomplete="off" required />
            </div>
            <small class="public-invoice-hint">Incluye la serie y el correlativo, por ejemplo: B001-00000001.</small>
          </div>

          <div class="public-invoice-optional">
            <div class="public-invoice-optional-heading">
              <span>Datos adicionales</span>
              <span class="public-invoice-optional-tag">Opcionales</span>
            </div>
            <p>Agrega uno de estos datos si necesitas afinar la búsqueda.</p>
            <div class="row gx-3 mt-2">
              <div class="col-md-6">
                <label class="form-label" for="issue-date">Fecha de emisión</label>
                <div class="public-invoice-input-wrap">
                  <i class="las la-calendar public-invoice-input-icon" aria-hidden="true"></i>
                  <input id="issue-date" v-model="form.issueDate" class="form-control" type="date" />
                </div>
              </div>
              <div class="col-md-6 mt-3 mt-md-0">
                <label class="form-label" for="total-amount">Importe total</label>
                <div class="public-invoice-input-wrap">
                  <i class="las la-coins public-invoice-input-icon" aria-hidden="true"></i>
                  <input id="total-amount" v-model.trim="form.totalAmount" class="form-control" inputmode="decimal" placeholder="0.00" />
                </div>
              </div>
            </div>
          </div>

          <button class="btn btn-primary-cd public-invoice-submit" type="submit" :disabled="isSearching">
            <span v-if="isSearching" class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
            <i v-else class="las la-search me-2" aria-hidden="true"></i>
            {{ isSearching ? 'Buscando comprobante...' : 'Buscar comprobante' }}
          </button>
          <p class="public-invoice-required-note"><span aria-hidden="true">*</span> Campos obligatorios</p>
        </form>

        <section class="public-invoice-panel public-invoice-result" aria-live="polite">
          <template v-if="result">
            <div class="public-invoice-result-heading">
              <span class="public-invoice-result-icon"><i class="las la-check" aria-hidden="true"></i></span>
              <div>
                <span :class="['public-invoice-status', { 'public-invoice-status-adjusted': result.invoice.adjustmentStatus !== 'none' }]">
                  {{ result.invoice.adjustmentStatus === 'none' ? 'Encontrado' : translateStatus(result.invoice.adjustmentStatus) }}
                </span>
                <h2>Comprobante localizado</h2>
                <p>{{ result.invoice.recipientName || 'Cliente' }}<span v-if="result.business.businessName"> · {{ result.business.businessName }}</span></p>
              </div>
            </div>

            <div class="public-invoice-code">
              <span>Número de comprobante</span>
              <strong>{{ result.invoice.code }}</strong>
            </div>

            <dl>
              <div>
                <dt>Emisión</dt>
                <dd>{{ result.invoice.dateLabel }}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>S/ {{ Number(result.invoice.totalAmount).toFixed(2) }}</dd>
              </div>
              <div v-if="result.invoice.billingRecipientName">
                <dt>Receptor</dt>
                <dd>{{ result.invoice.billingRecipientName }}</dd>
              </div>
            </dl>

            <div class="public-invoice-actions">
              <button class="btn btn-primary-cd" type="button" :disabled="isDownloadingPdf" @click="downloadPdf('ticket')">
                <span class="las la-file-pdf me-1" aria-hidden="true"></span>
                {{ isDownloadingPdf ? 'Generando...' : 'Descargar ticket' }}
              </button>
              <button class="btn btn-out-secondary-cd" type="button" :disabled="isDownloadingPdf" @click="downloadPdf('a4')">
                <span class="las la-file-pdf me-1" aria-hidden="true"></span>
                {{ isDownloadingPdf ? 'Generando...' : 'Descargar A4' }}
              </button>
              <button
                v-if="result.invoice.xmlAvailable"
                class="btn btn-out-secondary-cd"
                type="button"
                :disabled="downloadingDocument !== null"
                @click="downloadDocument('xml')"
              >
                {{ downloadingDocument === 'xml' ? 'Descargando...' : 'Descargar XML' }}
              </button>
              <button
                v-if="result.invoice.cdrAvailable"
                class="btn btn-out-secondary-cd"
                type="button"
                :disabled="downloadingDocument !== null"
                @click="downloadDocument('cdr')"
              >
                {{ downloadingDocument === 'cdr' ? 'Descargando...' : 'Descargar CDR' }}
              </button>
            </div>
          </template>
          <div v-else class="public-invoice-empty">
            <span class="public-invoice-empty-icon"><i class="las la-file-invoice" aria-hidden="true"></i></span>
            <h2>Tu comprobante aparecerá aquí</h2>
            <p>Ingresa el documento y el número de comprobante para consultar su información y descargar los archivos disponibles.</p>
            <div class="public-invoice-format-list" aria-label="Formatos disponibles">
              <span><i class="las la-file-pdf" aria-hidden="true"></i> PDF</span>
              <span><i class="las la-file-code" aria-hidden="true"></i> XML</span>
              <span><i class="las la-file-alt" aria-hidden="true"></i> CDR</span>
            </div>
          </div>
        </section>
      </div>
    </section>
  </main>
</template>

<style scoped>
.public-invoice-page {
  min-height: 100vh;
  background: var(--color-main-canvas, var(--color-background));
  color: var(--color-dark);
  padding: 1.5rem 0.85rem 2.5rem;
}

.public-invoice-shell {
  max-width: 1120px;
  margin: 0 auto;
}

.public-invoice-header {
  margin-bottom: 1.4rem;
}

.public-invoice-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2.25rem;
}

.public-invoice-brand {
  display: inline-flex;
  align-items: center;
  min-height: 2.5rem;
  text-decoration: none;
}

.public-invoice-brand:hover {
  opacity: 0.85;
}

.public-invoice-logo {
  width: 8.25rem;
  height: 5.05rem;
}

.public-invoice-portal {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--color-brand-border);
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-primary) 5%, var(--color-surface));
  color: var(--color-primary-hover);
  padding: 0.4rem 0.7rem;
  font-size: 0.76rem;
  font-weight: 600;
}

.public-invoice-intro {
  max-width: 670px;
}

.public-invoice-kicker {
  display: inline-block;
  margin-bottom: 0.45rem;
  color: var(--color-primary);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.public-invoice-header h1 {
  margin-bottom: 0.55rem;
  font-size: clamp(1.75rem, 4vw, 2.45rem);
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1.15;
}

.public-invoice-header p {
  color: var(--color-text-muted);
  font-size: 1rem;
  margin: 0;
}

.public-invoice-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  align-items: stretch;
}

.public-invoice-panel {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--surface-radius);
  padding: 1.15rem;
  box-shadow: var(--surface-shadow-soft);
}

.public-invoice-form {
  display: flex;
  flex-direction: column;
}

.public-invoice-panel-heading {
  display: flex;
  align-items: flex-start;
  gap: 0.8rem;
  margin-bottom: 1.25rem;
}

.public-invoice-step {
  display: grid;
  flex: 0 0 2.25rem;
  width: 2.25rem;
  height: 2.25rem;
  place-items: center;
  border-radius: 0.75rem;
  background: var(--color-brand-soft);
  color: var(--color-primary);
  font-weight: 700;
}

.public-invoice-panel-heading h2 {
  margin: 0 0 0.2rem;
  color: var(--color-text-strong);
  font-size: 1.1rem;
  font-weight: 700;
}

.public-invoice-panel-heading p,
.public-invoice-optional > p {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-secondary);
}

.public-invoice-field {
  margin-bottom: 1rem;
}

.public-invoice-field .form-label,
.public-invoice-optional .form-label {
  margin-bottom: 0.4rem;
  font-size: 0.84rem;
}

.public-invoice-input-wrap {
  position: relative;
}

.public-invoice-input-wrap .form-control {
  min-height: 2.9rem;
  padding-left: 2.65rem;
}

.public-invoice-input-icon {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 0.9rem;
  transform: translateY(-50%);
  color: var(--color-text-muted);
  font-size: 1.1rem;
  pointer-events: none;
}

.public-invoice-hint {
  display: block;
  margin-top: 0.4rem;
  color: var(--color-text-muted);
  font-size: var(--font-size-helper);
}

.public-invoice-optional {
  margin-top: 0.1rem;
  padding: 1rem 0 0;
  border-top: 1px solid var(--color-border);
}

.public-invoice-optional-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.25rem;
  color: var(--color-text-strong);
  font-size: 0.9rem;
  font-weight: 700;
}

.public-invoice-optional-tag {
  border-radius: 999px;
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
  padding: 0.2rem 0.55rem;
  font-size: 0.7rem;
  font-weight: 600;
}

.public-invoice-submit {
  width: 100%;
  min-height: 2.9rem;
  margin-top: 1.25rem;
}

.public-invoice-required-note {
  margin: 0.55rem 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-helper);
  text-align: center;
}

.public-invoice-required-note span {
  color: var(--color-error);
}

.public-invoice-result {
  min-height: 360px;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.public-invoice-result-heading {
  display: flex;
  align-items: flex-start;
  gap: 0.8rem;
}

.public-invoice-result-icon {
  display: grid;
  flex: 0 0 2.5rem;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border-radius: 0.8rem;
  background: var(--color-success-soft);
  color: var(--color-success);
  font-size: 1.25rem;
}

.public-invoice-status {
  display: inline-flex;
  color: var(--color-success-hover);
  background: var(--color-success-soft);
  border: 1px solid var(--color-success-border);
  border-radius: 999px;
  padding: 0.2rem 0.6rem;
  font-size: 0.72rem;
  font-weight: 700;
  margin-bottom: 0.45rem;
}

.public-invoice-status-adjusted {
  color: var(--color-warning-hover);
  background: var(--color-warning-soft);
  border-color: var(--color-warning-border);
}

.public-invoice-result h2 {
  margin: 0 0 0.15rem;
  font-size: 1.1rem;
  font-weight: 700;
}

.public-invoice-result p {
  color: var(--color-text-muted);
  margin: 0;
}

.public-invoice-code {
  display: grid;
  gap: 0.25rem;
  padding: 0.85rem 1rem;
  border: 1px solid var(--color-brand-border);
  border-radius: var(--surface-radius-sm);
  background: var(--color-brand-soft);
}

.public-invoice-code span {
  color: var(--color-text-muted);
  font-size: var(--font-size-helper);
}

.public-invoice-code strong {
  color: var(--color-primary-hover);
  font-size: 1.1rem;
  overflow-wrap: anywhere;
}

.public-invoice-result dl {
  display: grid;
  gap: 0.65rem;
  margin: 0;
}

.public-invoice-result dl > div {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid var(--color-border-soft);
  padding-bottom: 0.65rem;
  font-size: var(--font-size-secondary);
}

.public-invoice-result dt {
  color: var(--color-text-muted);
  font-weight: 600;
}

.public-invoice-result dd {
  margin: 0;
  text-align: right;
}

.public-invoice-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
  margin-top: auto;
}

.public-invoice-actions .btn {
  flex: 1 1 auto;
}

.public-invoice-empty {
  flex: 1;
  min-height: 280px;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.7rem;
  color: var(--color-text-muted);
  text-align: center;
}

.public-invoice-empty-icon {
  display: grid;
  width: 4rem;
  height: 4rem;
  margin-bottom: 0.2rem;
  place-items: center;
  border: 1px solid var(--color-brand-border);
  border-radius: 1.25rem;
  background: var(--color-brand-soft);
  color: var(--color-primary);
  font-size: 2rem;
}

.public-invoice-empty h2 {
  margin: 0;
  color: var(--color-text-strong);
  font-size: 1rem;
  font-weight: 700;
}

.public-invoice-empty p {
  max-width: 25rem;
  margin: 0;
  font-size: var(--font-size-secondary);
  line-height: 1.5;
}

.public-invoice-format-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.45rem;
  margin-top: 0.35rem;
}

.public-invoice-format-list span {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.3rem 0.55rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-size: 0.72rem;
  font-weight: 600;
}

@media (min-width: 768px) {
  .public-invoice-grid {
    grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
    gap: 1.25rem;
  }

  .public-invoice-page {
    padding: 2.75rem 1.5rem 4rem;
  }

  .public-invoice-header {
    margin-bottom: 1.8rem;
  }

  .public-invoice-topbar {
    margin-bottom: 2.75rem;
  }

  .public-invoice-panel {
    padding: 1.6rem;
  }

  .public-invoice-result {
    min-height: 440px;
  }

  .public-invoice-actions .btn {
    flex: 0 1 auto;
  }
}

@media (max-width: 420px) {
  .public-invoice-portal {
    font-size: 0.68rem;
    padding-inline: 0.55rem;
  }

  .public-invoice-panel {
    padding: 1rem;
  }
}
</style>
