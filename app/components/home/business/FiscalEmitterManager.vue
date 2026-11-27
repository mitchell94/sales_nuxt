<script setup lang="ts">
// imports
import Swal from 'sweetalert2'
import FiscalEmitterFormModal from '~/components/home/business/FiscalEmitterFormModal.vue'
import type { FiscalEmitter } from '~/composables/useFiscalEmitter'
import type { FiscalAffectationType } from '~/composables/useFiscalTax'

// props & emits
const emit = defineEmits<{
  select: [emitter: FiscalEmitter]
  changed: []
}>()

const { archiveFiscalEmitter, getFiscalEmitters } =
  // composables
  useFiscalEmitter()
const { can } = useAuthorization()
const { error, success } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const { getFiscalTaxConfiguration } = useFiscalTax()
const { getStatusBadgeClass, translateStatus } = useUiLabels()

// data
const emitters = ref<FiscalEmitter[]>([])
const affectationTypes = ref<FiscalAffectationType[]>([])
const emitterStatusFilter = ref<'active' | 'archived' | ''>('active')
const formOpen = ref(false)
const selectedEmitter = ref<FiscalEmitter | null>(null)

// functions
const openCreateFiscalEmitterForm = () => {
  selectedEmitter.value = null
  formOpen.value = true
}
const closeFiscalEmitterForm = () => {
  selectedEmitter.value = null
  formOpen.value = false
}
const loadFiscalEmitterData = async () => {
  const [emittersResponse, taxResponse] = await Promise.all([
    getFiscalEmitters(),
    getFiscalTaxConfiguration(),
  ])
  if (emittersResponse.success) {
    emitters.value = emittersResponse.fiscalEmitters
    if (!emitters.value.length && canManage.value) openCreateFiscalEmitterForm()
  }
  if (taxResponse.success) affectationTypes.value = taxResponse.affectationTypes || []
}
const openFiscalEmitterEditForm = (emitter: FiscalEmitter) => {
  selectedEmitter.value = emitter
  formOpen.value = true
}
const handleFiscalEmitterFormSaved = async () => {
  closeFiscalEmitterForm()
  await loadFiscalEmitterData()
  emit('changed')
}
const handleSelectFiscalEmitter = (emitter: FiscalEmitter) => emit('select', emitter)
const handleArchiveFiscalEmitter = async (emitter: FiscalEmitter) => {
  const result = await Swal.fire({
    title: 'Archivar emisor fiscal',
    text: 'Las ventas y documentos históricos conservarán sus snapshots.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Archivar',
    cancelButtonText: 'Cancelar',
  })
  if (!result.isConfirmed) return
  try {
    const response = await archiveFiscalEmitter(emitter.id)
    if (response.success) {
      success('Emisor fiscal archivado')
      if (selectedEmitter.value?.id === emitter.id) closeFiscalEmitterForm()
      await loadFiscalEmitterData()
      emit('changed')
    }
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo archivar el emisor fiscal'))
  }
}

// computed
const canManage = computed(() => can('fiscal-emitters.manage'))
const visibleEmitters = computed(() =>
  emitterStatusFilter.value
    ? emitters.value.filter((emitter) => emitter.status === emitterStatusFilter.value)
    : emitters.value,
)

// lifecycle
onMounted(loadFiscalEmitterData)
</script>

<template>
  <section v-if="canManage" class="card card-form">
    <div class="card-body">
      <div class="card-head">
        <div>
          <h2 class="card-title">Emisores fiscales</h2>
          <p class="section-copy">
            El negocio es el contexto operativo. Cada venta y serie pertenece explícitamente a un
            emisor.
          </p>
        </div>
        <button
          type="button"
          class="btn btn-primary-cd"
          @click="openCreateFiscalEmitterForm"
        >
          <span class="las la-plus me-1" aria-hidden="true"></span>Nuevo
        </button>
      </div>
      <div>
        <div class="row gx-3 align-items-end mb-3">
          <div class="col-md-4">
            <label for="fiscal-emitter-status-filter" class="form-label">Estado</label>
            <select
              id="fiscal-emitter-status-filter"
              v-model="emitterStatusFilter"
              class="form-select"
            >
              <option value="active">Activos</option>
              <option value="">Todos</option>
              <option value="archived">Archivados</option>
            </select>
          </div>
        </div>
        <div class="table-responsive">
          <table class="table table-sm table-bordered cd-data-table">
            <thead class="table-light">
              <tr>
                <th>Emisor</th>
                <th>Identidad</th>
                <th>Perfil</th>
                <th>Estado</th>
                <th class="table-actions">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!visibleEmitters.length">
                <td colspan="5" class="text-muted">
                  No hay emisores fiscales para el estado seleccionado.
                </td>
              </tr>
              <tr v-for="emitter in visibleEmitters" :key="emitter.id">
                <td>{{ emitter.legalName }}</td>
                <td>{{ emitter.documentNumber || 'Sin RUC' }}</td>
                <td>
                  {{
                    emitter.emissionProfile === 'ticket_only'
                      ? 'Solo ticket interno — no SUNAT'
                      : 'CPE de tercera categoría'
                  }}
                </td>
                <td>
                  <span :class="getStatusBadgeClass(emitter.status)">
                    {{ translateStatus(emitter.status) }}
                  </span>
                </td>
                <td class="table-actions">
                  <button
                    class="btn btn-sm btn-secondary-cd"
                    title="Configurar emisor"
                    @click="handleSelectFiscalEmitter(emitter)"
                  >
                    <i class="las la-cog la-fw" aria-hidden="true"></i></button
                  ><button
                    class="btn btn-sm btn-out-secondary-cd"
                    title="Editar emisor"
                    @click="openFiscalEmitterEditForm(emitter)"
                  >
                    <i class="las la-pen la-fw" aria-hidden="true"></i></button
                  ><button
                    v-if="emitter.status !== 'archived'"
                    class="btn btn-sm btn-out-error-cd"
                    title="Archivar emisor"
                    @click="handleArchiveFiscalEmitter(emitter)"
                  >
                    <i class="las la-ban la-fw" aria-hidden="true"></i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
  <div v-else class="alert alert-info mb-0" role="status">
    La administración de emisores fiscales está reservada al perfil Administrador. Contacta a la
    persona administradora de tu negocio si necesitas añadir, editar o archivar un emisor.
  </div>

  <FiscalEmitterFormModal
    v-if="canManage"
    :is-open="formOpen"
    :emitter="selectedEmitter"
    :affectation-types="affectationTypes"
    @close="closeFiscalEmitterForm"
    @saved="handleFiscalEmitterFormSaved"
  />
</template>
