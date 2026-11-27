<script setup lang="ts">
// imports
import type { FiscalEmitter, FiscalEmitterPayload } from '~/composables/useFiscalEmitter'
import type { FiscalAffectationType } from '~/composables/useFiscalTax'

// props & emits
const props = defineProps<{
  isOpen: boolean
  emitter: FiscalEmitter | null
  affectationTypes: FiscalAffectationType[]
}>()
const emit = defineEmits<{
  close: []
  saved: []
}>()

// composables
const { createFiscalEmitter, updateFiscalEmitter } = useFiscalEmitter()
const { error, success } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const { getTaxpayerByRuc } = useTaxpayer()
const submitGuard = useSubmitGuard()

// data
const rucLookupLoading = ref(false)
const isInitializingForm = ref(false)
const getEmptyFiscalEmitterForm = (): FiscalEmitterPayload => ({
  legalSubjectType: 'company',
  emissionProfile: 'cpe_third_category',
  emissionChannel: 'cpe_sunat_direct',
  identityDocumentType: 'ruc',
  status: 'draft',
  legalName: '',
  tradeName: null,
  documentNumber: '',
  sunatStatus: null,
  sunatCondition: null,
  countryCode: 'PE',
  ubigeo: null,
  department: null,
  province: null,
  district: null,
  addressLine1: null,
  urbanization: null,
  addressTypeCode: '0000',
  notes: null,
  defaultAffectationTypeId: null,
})
const form = reactive<FiscalEmitterPayload>(getEmptyFiscalEmitterForm())

// functions
const resetForm = () => {
  isInitializingForm.value = true
  Object.assign(form, getEmptyFiscalEmitterForm())
  if (props.emitter) Object.assign(form, props.emitter)
  isInitializingForm.value = false
}

const normalizeRucDigits = (value: string) => value.replace(/\D/g, '')

const loadTaxpayerByRuc = async () => {
  const ruc = normalizeRucDigits(form.documentNumber)
  if (form.emissionProfile !== 'cpe_third_category' || !/^\d{11}$/.test(ruc)) {
    error('El RUC debe tener 11 dígitos antes de consultarlo')
    return
  }
  rucLookupLoading.value = true
  try {
    const taxpayer = await getTaxpayerByRuc(ruc)
    form.documentNumber = taxpayer.ruc
    form.legalName = taxpayer.legalName
    form.tradeName = form.tradeName || taxpayer.legalName
    form.sunatStatus = taxpayer.status
    form.sunatCondition = taxpayer.domicileCondition
    if (taxpayer.ubigeo !== '-') form.ubigeo = taxpayer.ubigeo
    success('Datos del RUC cargados')
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo consultar el RUC'))
  } finally {
    rucLookupLoading.value = false
  }
}

const closeModal = () => {
  if (submitGuard.disabled) return
  emit('close')
}

const submitFiscalEmitterForm = async () => {
  try {
    await submitGuard.submit(async () => {
      const requiresFiscalAffectation = form.emissionProfile === 'cpe_third_category'
      if (
        !form.legalName.trim() ||
        (requiresFiscalAffectation && !form.defaultAffectationTypeId) ||
        (requiresFiscalAffectation && !/^\d{11}$/.test(form.documentNumber))
      ) {
        error(
          requiresFiscalAffectation && !form.defaultAffectationTypeId
            ? 'Selecciona la afectación fiscal predeterminada del emisor'
            : requiresFiscalAffectation
              ? 'Indica el nombre fiscal y un RUC de 11 dígitos'
              : 'Indica el nombre fiscal y el documento de identidad',
        )
        return
      }

      const payload: FiscalEmitterPayload = {
        ...form,
        emissionChannel: form.emissionProfile === 'ticket_only' ? 'none' : form.emissionChannel,
        defaultAffectationTypeId: requiresFiscalAffectation ? form.defaultAffectationTypeId : null,
        legalName: form.legalName.trim(),
        documentNumber: form.documentNumber.trim(),
      }
      const response = props.emitter
        ? await updateFiscalEmitter(props.emitter.id, payload)
        : await createFiscalEmitter(payload)
      if (response.success) {
        success(props.emitter ? 'Emisor fiscal actualizado' : 'Emisor fiscal registrado')
        emit('saved')
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo guardar el emisor fiscal'))
  }
}

// computed
const legalSubjectOptions = computed(() =>
  form.emissionProfile === 'ticket_only'
    ? [{ value: 'natural_person_without_business', label: 'Persona natural sin negocio' }]
    : [
        { value: 'natural_person', label: 'Persona natural con negocio' },
        { value: 'company', label: 'Persona jurídica' },
        { value: 'eirl', label: 'Persona jurídica (E.I.R.L.)' },
        { value: 'other', label: 'Otra forma jurídica' },
      ],
)

// watchers
watch(
  [() => props.isOpen, () => props.emitter?.id],
  ([isOpen]) => {
    if (isOpen) resetForm()
  },
  { immediate: true },
)

watch(
  () => form.emissionProfile,
  (profile) => {
    if (isInitializingForm.value) return
    form.emissionChannel = profile === 'ticket_only' ? 'none' : 'cpe_sunat_direct'
    form.identityDocumentType = profile === 'ticket_only' ? 'dni' : 'ruc'
    if (profile === 'ticket_only') form.defaultAffectationTypeId = null
    form.legalSubjectType =
      profile === 'ticket_only' ? 'natural_person_without_business' : 'natural_person'
  },
  { flush: 'sync' },
)
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.isOpen"
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fiscal-emitter-form-title"
    >
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-body">
            <div class="modal-head">
              <h2 id="fiscal-emitter-form-title" class="modal-title">
                {{ props.emitter ? 'Actualizar emisor fiscal' : 'Registrar emisor fiscal' }}
              </h2>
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
                <label class="form-label form-label-required">Perfil de emisión</label>
                <select v-model="form.emissionProfile" class="form-select">
                  <option value="cpe_third_category">CPE de tercera categoría</option>
                  <option value="ticket_only">Solo ticket interno — no SUNAT</option>
                </select>
                <div
                  v-if="props.emitter"
                  class="cd-inline-message cd-inline-message-warning"
                >
                  Si el emisor ya tiene comprobantes, series, asignaciones o configuración SUNAT,
                  su perfil e identidad no se pueden cambiar. Registra un nuevo emisor para operar
                  como ticket interno.
                </div>
              </div>
              <div class="col-md-6 mt-3 mt-md-0">
                <label class="form-label form-label-required">Tipo de sujeto</label>
                <select v-model="form.legalSubjectType" class="form-select">
                  <option v-for="option in legalSubjectOptions" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </option>
                </select>
                <div class="form-text">
                  {{
                    form.emissionProfile === 'ticket_only'
                      ? 'Puede registrar internamente operaciones que luego deban documentarse por cuarta categoría, pero no genera RHE ni comprobantes SUNAT.'
                      : 'Este perfil está destinado a emisores de tercera categoría.'
                  }}
                </div>
              </div>
            </div>
            <div v-if="form.emissionProfile === 'cpe_third_category'" class="row gx-3">
              <div class="col-md-6 mt-3">
                <label class="form-label form-label-required">Afectación fiscal predeterminada</label>
                <select v-model="form.defaultAffectationTypeId" class="form-select" required>
                  <option :value="null" disabled>Selecciona una afectación fiscal</option>
                  <option
                    v-for="affectation in props.affectationTypes"
                    :key="affectation.id"
                    :value="String(affectation.id)"
                  >
                    {{ affectation.code }} · {{ affectation.name }}
                  </option>
                </select>
                <div class="form-text">Se aplicará cuando la línea no tenga una afectación específica.</div>
              </div>
            </div>
            <div class="row gx-3">
              <div class="col-md-5 mt-3">
                <label class="form-label form-label-required">Documento</label>
                <div class="input-group">
                  <input
                    v-model="form.documentNumber"
                    class="form-control"
                    inputmode="numeric"
                    :maxlength="form.emissionProfile === 'cpe_third_category' ? 11 : 20"
                  />
                  <button
                    v-if="form.emissionProfile === 'cpe_third_category'"
                    type="button"
                    class="btn btn-secondary-cd"
                    title="Consultar RUC"
                    :disabled="rucLookupLoading || submitGuard.disabled"
                    @click="loadTaxpayerByRuc"
                  >
                    <i :class="rucLookupLoading ? 'las la-circle-notch la-spin' : 'las la-search'" aria-hidden="true"></i>
                  </button>
                </div>
                <div class="form-text">
                  {{ form.emissionProfile === 'cpe_third_category' ? 'RUC obligatorio para CPE.' : 'No requiere RUC ni credenciales SUNAT.' }}
                </div>
              </div>
              <div class="col-md-7 mt-3">
                <label class="form-label form-label-required">Nombre fiscal</label>
                <input v-model="form.legalName" class="form-control" />
              </div>
            </div>
            <div class="row gx-3">
              <div class="col-md-6 mt-3">
                <label class="form-label">Canal</label>
                <input
                  class="form-control"
                  :value="form.emissionProfile === 'ticket_only' ? 'Sin canal SUNAT' : 'SUNAT directo'"
                  readonly
                />
              </div>
              <div class="col-md-6 mt-3">
                <label class="form-label">Estado</label>
                <select v-model="form.status" class="form-select">
                  <option value="draft">Borrador</option>
                  <option value="pending_validation">Pendiente de validación</option>
                  <option value="active">Activo</option>
                  <option value="suspended">Suspendido</option>
                </select>
              </div>
            </div>
            <div class="row gx-3">
              <div class="col-12 mt-3">
                <label class="form-label">Domicilio fiscal</label>
                <input v-model="form.addressLine1" class="form-control" />
              </div>
            </div>

            <div class="modal-actions">
              <button type="button" class="btn btn-out-dark-cd" :disabled="submitGuard.disabled" @click="closeModal">
                Cancelar
              </button>
              <button type="button" class="btn btn-primary-cd" :disabled="submitGuard.disabled" @click="submitFiscalEmitterForm">
                {{ submitGuard.disabled ? 'Guardando…' : props.emitter ? 'Actualizar' : 'Guardar' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
