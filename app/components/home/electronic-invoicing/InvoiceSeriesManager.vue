<script setup lang="ts">
// imports
import Swal from 'sweetalert2'
import type { InvoiceSeriesEmitter, InvoiceSeriesItem } from '~/composables/useInvoiceSeries'

// props & emits
const props = defineProps<{ fiscalEmitterRefreshKey?: number }>()

// composables
const { success, error } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const { getStatusBadgeClass, translateStatus } = useUiLabels()
const { can } = useAuthorization()
const {
  getInvoiceSeries,
  getInvoiceSeriesEmitters,
  createInvoiceSeries,
  updateInvoiceSeries,
  deleteInvoiceSeries,
} = useInvoiceSeries()
const submitGuard = useSubmitGuard()
const rowActionGuard = useSubmitGuard()

type InvoiceSeriesRow = InvoiceSeriesItem & {
  _nextCorrelative: string
}

// data
const invoiceSeries = ref<InvoiceSeriesRow[]>([])
const fiscalEmitters = ref<InvoiceSeriesEmitter[]>([])

const invoiceSeriesId = ref<string | null>(null)
const fiscalEmitterId = ref<string | null>(null)
const documentType = ref('internal_ticket')
const series = ref<string | null>(null)
const nextCorrelative = ref(1)

const isEditing = ref(false)
const isDisabled = ref(true)

// functions
const documentTypeLabel = (value: string) =>
  documentTypeOptions.value.find((option) => option.value === value)?.label || value
const canManageSeriesRow = (item: InvoiceSeriesRow) =>
  Boolean(item.documentType)

const resetForm = () => {
  invoiceSeriesId.value = null
  fiscalEmitterId.value = null
  documentType.value = 'internal_ticket'
  series.value = null
  nextCorrelative.value = 1
  isEditing.value = false
}

const loadInvoiceSeries = async () => {
  const response = await getInvoiceSeries()

  if (response.success) {
    invoiceSeries.value = response.invoiceSeries.map((item) => ({
      ...item,
      _nextCorrelative: String(item.nextCorrelative).padStart(6, '0'),
    }))
  }
}

const loadFiscalEmitters = async () => {
  const response = await getInvoiceSeriesEmitters()
  if (response.success) fiscalEmitters.value = response.fiscalEmitters
}

const fiscalEmitterLabel = (id: string) => {
  const emitter = fiscalEmitters.value.find((item) => item.id === id)
  return emitter ? `${emitter.legalName} · ${emitter.documentNumber}` : id
}

const submitCreateInvoiceSeries = async () => {
  try {
    await submitGuard.submit(async () => {
      if (!fiscalEmitterId.value) {
        error('Selecciona el emisor fiscal de la serie')
        return
      }
      if (!String(series.value || '').trim()) {
        error('La serie es obligatoria')
        return
      }
      if (!Number.isInteger(Number(nextCorrelative.value)) || Number(nextCorrelative.value) < 1) {
        error('El siguiente correlativo debe ser un entero mayor que 0')
        return
      }
      const response = await createInvoiceSeries({
        fiscalEmitterId: fiscalEmitterId.value,
        documentType: documentType.value,
        series: series.value,
        nextCorrelative: Number(nextCorrelative.value),
      })

      if (response.success) {
        loadInvoiceSeries()
        success('Serie registrada')
        resetForm()
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo registrar la serie'))
  }
}

const editInvoiceSeries = (item: InvoiceSeriesRow) => {
  if (!canUpdateSeries.value) return

  isEditing.value = true
  invoiceSeriesId.value = item.id
  fiscalEmitterId.value = item.fiscalEmitterId
  documentType.value = item.documentType
  series.value = item.series
  nextCorrelative.value = item.nextCorrelative
}

const activateInvoiceSeries = async (item: InvoiceSeriesRow) => {
  try {
    await rowActionGuard.submit(async () => {
      const response = await updateInvoiceSeries(item.id, {
        documentType: item.documentType,
        series: item.series,
        nextCorrelative: item.nextCorrelative,
        isActive: true,
      })

      if (response.success) {
        await loadInvoiceSeries()
        success('Serie activada')
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo activar la serie'))
  }
}

const deactivateInvoiceSeries = async (item: InvoiceSeriesRow) => {
  try {
    await rowActionGuard.submit(async () => {
      const response = await updateInvoiceSeries(item.id, {
        documentType: item.documentType,
        series: item.series,
        nextCorrelative: item.nextCorrelative,
        isActive: false,
      })

      if (response.success) {
        await loadInvoiceSeries()
        success('Serie inactivada')
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo inactivar la serie'))
  }
}

const submitUpdateInvoiceSeries = async () => {
  try {
    await submitGuard.submit(async () => {
      isDisabled.value = true
      if (!invoiceSeriesId.value) return
      if (!String(series.value || '').trim()) {
        error('La serie es obligatoria')
        return
      }
      if (!Number.isInteger(Number(nextCorrelative.value)) || Number(nextCorrelative.value) < 1) {
        error('El siguiente correlativo debe ser un entero mayor que 0')
        return
      }

      const response = await updateInvoiceSeries(invoiceSeriesId.value, {
        documentType: documentType.value,
        series: series.value,
        nextCorrelative: Number(nextCorrelative.value),
      })

      if (response.success) {
        loadInvoiceSeries()
        success('Serie actualizada')
        resetForm()
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo actualizar la serie'))
  }
}

const submitDeleteInvoiceSeries = async (item: InvoiceSeriesRow) => {
  await rowActionGuard.submit(async () => {
    const response = await deleteInvoiceSeries(item.id)

    if (response.success) {
      loadInvoiceSeries()
      success('Registro eliminado')
      if (invoiceSeriesId.value === item.id) {
        resetForm()
      }
    }
  })
}

const openDelete = async (item: InvoiceSeriesRow) => {
  const result = await Swal.fire({
    title: 'Eliminar serie',
    text: 'Solo se pueden eliminar tickets internos inactivos y sin comprobantes emitidos.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Sí, eliminar',
    cancelButtonText: 'Cancelar',
  })

  if (result.isConfirmed) {
    try {
      await submitDeleteInvoiceSeries(item)
    } catch (caughtError) {
      error(getRequestErrorMessage(caughtError, 'No se pudo eliminar la serie'))
    }
  }
}

const placeholderSeries = computed(() => {
  if (documentType.value === 'internal_ticket') return 'T001'
  if (documentType.value === '03') return 'B001'
  if (documentType.value === '01') return 'F001'
  if (documentType.value === '07') return 'FC01 o BC01'
  if (documentType.value === 'RA') return 'RA'
  if (documentType.value === 'RC') return 'RC'
})

// computed
const canViewSeries = computed(() => can('invoice-series.list'))
const canCreateSeries = computed(() => can('invoice-series.create'))
const canUpdateSeries = computed(() => can('invoice-series.update'))
const canActivateSeries = computed(() => can('invoice-series.update'))
const canDeleteSeries = computed(() => can('invoice-series.remove'))
const canShowSeriesActions = computed(() => canUpdateSeries.value || canDeleteSeries.value)
const selectedFiscalEmitter = computed(() =>
  fiscalEmitters.value.find((emitter) => emitter.id === fiscalEmitterId.value) || null,
)
const documentTypeOptions = computed(() => [
  { value: 'internal_ticket', label: 'Ticket interno', enabled: true },
  { value: '03', label: 'Boleta electrónica', enabled: selectedFiscalEmitter.value?.emissionProfile === 'cpe_third_category' },
  { value: '01', label: 'Factura electrónica', enabled: selectedFiscalEmitter.value?.emissionProfile === 'cpe_third_category' },
  {
    value: '07',
    label: 'Nota de crédito electrónica',
    enabled: selectedFiscalEmitter.value?.emissionProfile === 'cpe_third_category',
  },
  {
    value: 'RA',
    label: 'Comunicación de baja de factura',
    enabled: selectedFiscalEmitter.value?.emissionProfile === 'cpe_third_category',
  },
  {
    value: 'RC',
    label: 'Comunicación de baja de boleta',
    enabled: selectedFiscalEmitter.value?.emissionProfile === 'cpe_third_category',
  },
])
const canEditCurrentForm = computed(() =>
  isEditing.value ? canUpdateSeries.value : canCreateSeries.value,
)
const isFormReadonly = computed(() => !canEditCurrentForm.value || submitGuard.disabled)
// watchers
watch(
  [fiscalEmitterId, documentType, series],
  ([newFiscalEmitterId, newDocumentType, newSeries]) => {
    isDisabled.value = !(newFiscalEmitterId && newDocumentType && String(newSeries || '').trim())
  },
  { immediate: true },
)

watch(
  () => props.fiscalEmitterRefreshKey,
  () => {
    if (canViewSeries.value) loadFiscalEmitters()
  },
)

// lifecycle
onMounted(() => {
  if (canViewSeries.value) {
    loadInvoiceSeries()
    loadFiscalEmitters()
  }
})

onActivated(() => {
  resetForm()
  isDisabled.value = false

  if (canViewSeries.value) {
    loadInvoiceSeries()
    loadFiscalEmitters()
  }
})
</script>

<template>
  <div
    class="invoice-series-manager"
    :class="{
      'invoice-series-manager-without-form': !canCreateSeries && !canUpdateSeries,
    }"
  >
    <div class="series-form" v-if="canCreateSeries || canUpdateSeries">
      <div class="card card-form">
        <div class="card-body">
          <div class="card-head">
            <div>
              <h2 class="card-title">{{ isEditing ? 'Actualizar serie' : 'Registrar serie' }}</h2>
              <p class="section-copy">
                {{
                  isEditing
                    ? 'Ajusta el siguiente correlativo con cuidado.'
                    : 'Registra una serie para emitir comprobantes.'
                }}
              </p>
            </div>
          </div>

          <div class="mb-3">
            <label for="fiscal-emitter-id" class="form-label form-label-required">Emisor fiscal</label>
            <select id="fiscal-emitter-id" v-model="fiscalEmitterId" class="form-select" :disabled="isFormReadonly || isEditing">
              <option :value="null">Selecciona un emisor activo</option>
              <option v-for="emitter in fiscalEmitters" :key="emitter.id" :value="emitter.id">
                {{ emitter.legalName }} · {{ emitter.documentNumber || 'Sin documento' }} · {{ emitter.emissionProfile === 'ticket_only' ? 'Solo ticket interno — no SUNAT' : 'CPE de tercera categoría' }}
              </option>
            </select>
            <div v-if="isEditing" class="form-text">El emisor de una serie no se puede cambiar.</div>
            <div
              v-else-if="!fiscalEmitters.length"
              class="cd-inline-message cd-inline-message-warning"
            >
              No hay emisores fiscales activos disponibles. Activa el emisor desde “Emisores fiscales”; un perfil “Solo ticket interno — no SUNAT” puede registrar tickets y no requiere credenciales SUNAT.
            </div>
            <div
              v-else-if="selectedFiscalEmitter?.emissionProfile === 'ticket_only'"
              class="form-text series-emitter-note-info"
            >
              Este emisor solo permite series de ticket interno.
            </div>
          </div>
          <div class="mb-3">
            <label for="documenttype-id" class="form-label">Tipo</label>
            <select
              id="documenttype-id"
              class="form-select"
              v-model="documentType"
              :disabled="isFormReadonly"
            >
              <option
                v-for="option in documentTypeOptions"
                :key="option.value"
                :value="option.value"
                :disabled="!option.enabled"
              >
                {{ option.label }}
              </option>
            </select>
          </div>
          <div class="mb-3">
            <label for="series-id" class="form-label form-label-required">Serie</label>
            <input
              id="series-id"
              type="text"
              class="form-control"
              :placeholder="placeholderSeries"
              v-model="series"
              :disabled="isFormReadonly"
            />
          </div>
          <div class="mb-3">
            <label for="nextcorrleative-id" class="form-label form-label-required">
              {{ isEditing ? 'Ajustar siguiente correlativo' : 'Siguiente correlativo' }}
            </label>
            <input
              v-model.number="nextCorrelative"
              type="number"
              id="nextcorrleative-id"
              class="form-control"
              min="1"
              :disabled="isFormReadonly"
            />
            <div v-if="isEditing" class="form-text">
              No uses un número menor al último comprobante emitido.
            </div>
          </div>
          <div class="card-actions">
            <button
              v-if="isEditing"
              type="button"
              class="btn btn-out-dark-cd"
              :disabled="submitGuard.disabled"
              @click="resetForm"
            >
              Cancelar
            </button>
            <button
              class="btn btn-primary-cd"
              :disabled="isDisabled || !canEditCurrentForm || submitGuard.disabled"
              @click="isEditing ? submitUpdateInvoiceSeries() : submitCreateInvoiceSeries()"
            >
              {{ isEditing ? 'Actualizar' : 'Guardar' }}
            </button>
          </div>
          <div v-if="!canCreateSeries && !canUpdateSeries" class="mt-2 text-muted small">
            Tu usuario no tiene permisos para registrar ni editar series.
          </div>
        </div>
      </div>
    </div>
    <div class="series-list">
      <div class="card">
        <div class="card-body">
          <div class="table-responsive">
            <table class="table table-sm table-bordered cd-data-table">
              <thead class="table-light">
                <tr>
                  <th>#</th>
                  <th>EMISOR</th>
                  <th>TIPO</th>
                  <th>SERIE</th>
                  <th>SIGUIENTE</th>
                  <th>ESTADO</th>
                  <th v-if="canShowSeriesActions" class="table-actions">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="invoiceSeries.length === 0">
                  <td :colspan="canShowSeriesActions ? 7 : 6" class="text-muted">No hay series registradas.</td>
                </tr>
                <tr v-for="(series, index) in invoiceSeries" :key="series.id">
                  <td>{{ index + 1 }}</td>
                  <td>{{ fiscalEmitterLabel(series.fiscalEmitterId) }}</td>
                  <td>{{ documentTypeLabel(series?.documentType || '') }}</td>
                  <td>{{ series?.series }}</td>
                  <td>{{ series?._nextCorrelative }}</td>
                  <td>
                    <span :class="getStatusBadgeClass(series.isActive ? 'active' : 'inactive')">
                      {{ translateStatus(series.isActive ? 'active' : 'inactive') }}
                    </span>
                  </td>
                  <td v-if="canShowSeriesActions" class="table-actions">
                    <button
                      v-if="canUpdateSeries"
                      class="btn btn-sm btn-out-secondary-cd"
                      :disabled="rowActionGuard.disabled || !canManageSeriesRow(series)"
                      title="Editar serie"
                      aria-label="Editar serie"
                      @click="editInvoiceSeries(series)"
                    >
                      <i class="las la-pen la-fw" aria-hidden="true"></i>
                    </button>
                    <button
                      v-if="canActivateSeries"
                      class="btn btn-sm btn-secondary-cd"
                      :disabled="
                        series.isActive || rowActionGuard.disabled || !canManageSeriesRow(series)
                      "
                      title="Activar serie"
                      aria-label="Activar serie"
                      @click="activateInvoiceSeries(series)"
                    >
                      <i class="las la-check la-fw" aria-hidden="true"></i>
                    </button>
                    <button
                      v-if="canActivateSeries && series.isActive"
                      class="btn btn-sm btn-out-error-cd"
                      :disabled="rowActionGuard.disabled || !canManageSeriesRow(series)"
                      title="Inactivar serie"
                      aria-label="Inactivar serie"
                      @click="deactivateInvoiceSeries(series)"
                    >
                      <i class="las la-ban la-fw" aria-hidden="true"></i>
                    </button>
                    <button
                      v-if="canDeleteSeries && series.documentType === 'internal_ticket'"
                      class="btn btn-sm btn-out-error-cd"
                      :disabled="
                        series.isActive || rowActionGuard.disabled || !canManageSeriesRow(series)
                      "
                      title="Eliminar serie"
                      aria-label="Eliminar serie"
                      @click="openDelete(series)"
                    >
                      <i class="las la-trash" aria-hidden="true"></i>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.invoice-series-manager {
  display: grid;
  grid-template-areas:
    'sf'
    'sl';
  grid-template-columns: minmax(0, 1fr);
  gap: var(--layout-gap-main);
}

.series-form {
  grid-area: sf;
  min-width: 0;
}

.series-list {
  grid-area: sl;
  min-width: 0;
}

.series-emitter-note-info {
  color: var(--color-info-hover);
}

@media (min-width: 992px) {
  .invoice-series-manager {
    grid-template-areas: 'sf sl';
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: var(--layout-gap-main-lg);
  }

  .invoice-series-manager-without-form {
    grid-template-areas: 'sl';
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
