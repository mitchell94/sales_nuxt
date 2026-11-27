<script setup lang="ts">
// imports
import type {
  BusinessBillingSettings,
  BusinessBillingSettingsPayload,
} from '~/composables/useBusinessBilling'
import { instantToPlainDate } from '~/utils/temporal'

// props & emits
const props = defineProps<{ fiscalEmitterId: string; emitterName: string; emissionProfile: 'cpe_third_category' | 'ticket_only' }>()

// composables
const { success, error, warning } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const { canAny, can } = useAuthorization()
const { getStatusBadgeClass } = useUiLabels()
const {
  getBusinessBillingSettings,
  uploadBusinessBillingCertificate,
  updateBusinessBillingSettings,
} = useBusinessBilling()
const { getTaxpayerByRuc } = useTaxpayer()
const submitGuard = useSubmitGuard()

// data
const settings = ref<BusinessBillingSettings | null>(null)
const emissionMode = ref<'simple_ticket' | 'sunat_cpe'>('simple_ticket')
const provider = ref<'none' | 'sunat_direct'>('none')
const sunatEnvironment = ref<'beta' | 'production'>('beta')
const legalName = ref('')
const tradeName = ref('')
const documentNumber = ref('')
const ubigeo = ref('')
const department = ref('')
const province = ref('')
const district = ref('')
const addressLine1 = ref('')
const urbanization = ref('')
const addressTypeCode = ref('0000')
const solUser = ref('')
const solPassword = ref('')
const certificateFile = ref<File | null>(null)
const certificatePassword = ref('')
const certificateInputKey = ref(0)
const certificateSubject = ref('')
const certificateExpiresAt = ref('')
const acceptedResponsibility = ref(false)
const notes = ref('')
const isLoading = ref(false)
const rucLookupLoading = ref(false)

const isSunatCpe = computed(() => props.emissionProfile === 'cpe_third_category' && emissionMode.value === 'sunat_cpe')
const statusLabel = computed(() => {
  if (!settings.value) return 'Sin cargar'
  if (settings.value.sunatConfigurationStatus === 'ready') return 'Lista'
  if (settings.value.sunatConfigurationStatus === 'inactive') return 'Inactiva'
  return 'Configuración pendiente'
})

const statusClass = computed(() => {
  if (settings.value?.sunatConfigurationStatus === 'ready') return getStatusBadgeClass('ready')
  if (settings.value?.sunatConfigurationStatus === 'inactive') return getStatusBadgeClass('inactive')
  return getStatusBadgeClass('pending')
})

// functions
const hydrateForm = (nextSettings: BusinessBillingSettings) => {
  settings.value = nextSettings
  emissionMode.value = nextSettings.emissionMode
  provider.value = nextSettings.provider
  sunatEnvironment.value = nextSettings.sunatEnvironment
  legalName.value = nextSettings.emitter.legalName || ''
  tradeName.value = nextSettings.emitter.tradeName || ''
  documentNumber.value = nextSettings.emitter.documentNumber || ''
  ubigeo.value = nextSettings.emitter.ubigeo || ''
  department.value = nextSettings.emitter.department || ''
  province.value = nextSettings.emitter.province || ''
  district.value = nextSettings.emitter.district || ''
  addressLine1.value = nextSettings.emitter.addressLine1 || ''
  urbanization.value = nextSettings.emitter.urbanization || ''
  addressTypeCode.value = nextSettings.emitter.addressTypeCode || '0000'
  certificateSubject.value = nextSettings.certificate.subject || ''
  certificateExpiresAt.value = nextSettings.certificate.expiresAt
    ? instantToPlainDate(nextSettings.certificate.expiresAt).toString()
    : ''
  acceptedResponsibility.value = Boolean(nextSettings.acceptedResponsibilityAt)
  notes.value = nextSettings.notes || ''
  solUser.value = ''
  solPassword.value = ''
  certificateFile.value = null
  certificatePassword.value = ''
  certificateInputKey.value += 1
}

const normalizeDigits = (value: string) => value.replace(/\D/g, '')

const lookupEmitterRuc = async () => {
  const emitterRuc = normalizeDigits(documentNumber.value)

  if (!/^\d{11}$/.test(emitterRuc)) {
    warning('RUC emisor debe tener 11 dígitos')
    return
  }

  rucLookupLoading.value = true

  try {
    const taxpayer = await getTaxpayerByRuc(emitterRuc)
    documentNumber.value = taxpayer.ruc
    legalName.value = taxpayer.legalName

    if (!tradeName.value.trim()) {
      tradeName.value = taxpayer.legalName
    }

    if (taxpayer.ubigeo !== '-') {
      ubigeo.value = taxpayer.ubigeo
    }

    success('Datos del RUC cargados')
  } catch (caughtError: any) {
    const status = caughtError?.response?.status
    error(
      status === 404
        ? 'No se encontró información para este RUC'
        : getRequestErrorMessage(caughtError, 'No se pudo consultar el RUC'),
    )
  } finally {
    rucLookupLoading.value = false
  }
}

const loadSettings = async () => {
  if (!canView.value) return

  isLoading.value = true
  try {
    const response = await getBusinessBillingSettings(props.fiscalEmitterId)
    if (response.success) hydrateForm(response.settings)
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo cargar la configuración de facturación'))
  } finally {
    isLoading.value = false
  }
}

const validateElectronicSettings = () => {
  if (!isSunatCpe.value) return true

  const errors: string[] = []
  const emitterRuc = normalizeDigits(documentNumber.value)
  if (provider.value === 'none') errors.push('Selecciona SUNAT directo')
  if (!/^\d{11}$/.test(emitterRuc)) errors.push('RUC emisor debe tener 11 dígitos')
  if (!legalName.value.trim()) errors.push('Razón social del emisor es obligatoria')
  if (!/^\d{6}$/.test(normalizeDigits(ubigeo.value))) errors.push('Ubigeo debe tener 6 dígitos')
  if (!/^\d{4}$/.test(normalizeDigits(addressTypeCode.value))) {
    errors.push('Código de domicilio fiscal debe tener 4 dígitos')
  }
  if (!addressLine1.value.trim()) errors.push('Dirección fiscal es obligatoria')
  if (!department.value.trim()) errors.push('Departamento es obligatorio')
  if (!province.value.trim()) errors.push('Provincia es obligatoria')
  if (!district.value.trim()) errors.push('Distrito es obligatorio')
  if (!settings.value?.solUserConfigured && !solUser.value.trim())
    errors.push('Usuario SOL es obligatorio')
  if (!settings.value?.solPasswordConfigured && !solPassword.value.trim())
    errors.push('Clave SOL es obligatoria')
  if (
    !(settings.value?.certificate.configured && settings.value?.privateKeyConfigured) &&
    !certificateFile.value
  ) {
    errors.push('Certificado .p12 o .pfx es obligatorio')
  }
  if (certificateFile.value && !certificatePassword.value)
    errors.push('Contraseña del certificado es obligatoria')
  if (!acceptedResponsibility.value)
    errors.push('Debes aceptar la responsabilidad de emisión electrónica')

  if (errors[0]) {
    warning(errors[0])
    return false
  }

  return true
}

const buildPayload = (): BusinessBillingSettingsPayload => {
  const payload: BusinessBillingSettingsPayload = {
    fiscalEmitterId: props.fiscalEmitterId,
    emissionMode: emissionMode.value,
    provider: isSunatCpe.value ? provider.value : 'none',
    sunatEnvironment: sunatEnvironment.value,
    acceptedResponsibility: acceptedResponsibility.value,
    notes: notes.value.trim() || null,
  }

  if (!isSunatCpe.value) return payload

  Object.assign(payload, {
    legalName: legalName.value.trim() || null,
    tradeName: tradeName.value.trim() || null,
    documentNumber: normalizeDigits(documentNumber.value) || null,
    ubigeo: normalizeDigits(ubigeo.value) || null,
    department: department.value.trim() || null,
    province: province.value.trim() || null,
    district: district.value.trim() || null,
    addressLine1: addressLine1.value.trim() || null,
    urbanization: urbanization.value.trim() || null,
    addressTypeCode: normalizeDigits(addressTypeCode.value) || '0000',
  })

  if (solUser.value.trim()) payload.solUser = solUser.value.trim()
  if (solPassword.value) payload.solPassword = solPassword.value

  return payload
}

const submitSettings = async () => {
  if (!validateElectronicSettings()) return

  try {
    await submitGuard.submit(async () => {
      let response = await updateBusinessBillingSettings(buildPayload())
      if (certificateFile.value) {
        response = await uploadBusinessBillingCertificate(
          certificateFile.value,
          certificatePassword.value,
          props.fiscalEmitterId,
        )
      }
      if (response.success) {
        hydrateForm(response.settings)
        success('Configuración de facturación actualizada')
      }
    })
  } catch (caughtError) {
    error(
      getRequestErrorMessage(caughtError, 'No se pudo actualizar la configuración de facturación'),
    )
  }
}

// computed
const canView = computed(() => can('business-billing.get-settings'))
const canUpdate = computed(() => canAny(['business-billing.update-settings']))
const canUpdateCertificate = computed(() => canAny(['business-billing.update-certificate']))

// watchers
watch(emissionMode, (nextMode) => {
  if (nextMode === 'simple_ticket') {
    provider.value = 'none'
    return
  }

  if (provider.value === 'none') {
    provider.value = 'sunat_direct'
  }
})

// lifecycle
onMounted(loadSettings)
watch(() => props.fiscalEmitterId, loadSettings)

const selectCertificateFile = (event: Event) => {
  certificateFile.value = (event.target as HTMLInputElement).files?.[0] || null
}
onActivated(loadSettings)
</script>

<template>
  <div v-if="canView">
    <div class="card card-form">
      <div class="card-body">
        <div class="card-head">
          <div>
            <h2 class="card-title">Perfil del emisor: {{ emitterName }}</h2>
            <p class="section-copy">
              Ticket interno siempre disponible. Factura y boleta requieren configuración SUNAT.
            </p>
          </div>
          <span :class="statusClass">{{ statusLabel }}</span>
        </div>

        <div class="cd-grid emitter-sections">
          <div class="emitter-section">
            <h3 class="card-section-label">Modo de emisión</h3>

            <div class="row gx-3">
              <div class="col-md-4">
                <label class="form-label">Facturación electrónica</label>
                <select
                  v-model="emissionMode"
                  class="form-select"
                  :disabled="!canUpdate || submitGuard.disabled"
                >
                  <option value="simple_ticket">Desactivada: solo ticket interno</option>
                  <option v-if="props.emissionProfile === 'cpe_third_category'" value="sunat_cpe">
                    Activada: factura y boleta
                  </option>
                </select>
              </div>
              <div class="col-md-4 mt-3 mt-md-0">
                <label class="form-label">Proveedor</label>
                <select
                  v-model="provider"
                  class="form-select"
                  :disabled="!isSunatCpe || !canUpdate || submitGuard.disabled"
                >
                  <option value="none">Ninguno</option>
                  <option value="sunat_direct">SUNAT directo</option>
                </select>
              </div>
              <div class="col-md-4 mt-3 mt-md-0">
                <label class="form-label">Entorno SUNAT</label>
                <select
                  v-model="sunatEnvironment"
                  class="form-select"
                  :disabled="!isSunatCpe || !canUpdate || submitGuard.disabled"
                >
                  <option value="beta">Beta (pruebas)</option>
                  <option value="production">Producción</option>
                </select>
              </div>
              <div class="col-12 mt-3">
                <div v-if="sunatEnvironment === 'production'" class="alert alert-warning mb-0">
                  Los comprobantes se enviarán a SUNAT producción. Verifica que el emisor tenga certificado y credenciales SOL de producción.
                </div>
                <div v-else class="alert alert-info mb-0">
                  Beta es el entorno de pruebas de SUNAT; los comprobantes enviados allí no son comprobantes tributarios reales.
                </div>
              </div>
            </div>
          </div>

          <template v-if="isSunatCpe">
            <div class="emitter-section">
              <h3 class="card-section-label">Identidad fiscal</h3>

              <div class="row gx-3">
                <div class="col-md-4">
                  <label class="form-label form-label-required">RUC emisor</label>
                  <div class="input-group">
                    <input
                      v-model="documentNumber"
                      class="form-control"
                      maxlength="11"
                      inputmode="numeric"
                      :disabled="!canUpdate || submitGuard.disabled"
                    />
                    <button
                      type="button"
                      class="btn btn-secondary-cd"
                      title="Consultar RUC"
                      :disabled="!canUpdate || submitGuard.disabled || rucLookupLoading"
                      @click="lookupEmitterRuc"
                    >
                      <i
                        :class="
                          rucLookupLoading ? 'las la-circle-notch la-spin' : 'las la-search'
                        "
                       aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
                <div class="col-md-8 mt-3 mt-md-0">
                  <label class="form-label form-label-required">Razón social</label>
                  <input
                    v-model="legalName"
                    class="form-control"
                    :disabled="!canUpdateCertificate || submitGuard.disabled"
                  />
                </div>
                <div class="col-12 mt-3">
                  <label class="form-label">Nombre comercial</label>
                  <input
                    v-model="tradeName"
                    class="form-control"
                    :disabled="!canUpdateCertificate || submitGuard.disabled || !certificateFile"
                  />
                </div>
              </div>
            </div>

            <div class="emitter-section">
              <h3 class="card-section-label">Dirección fiscal</h3>

              <div class="row gx-3">
                <div class="col-md-4">
                  <label class="form-label form-label-required">Ubigeo</label>
                  <input
                    v-model="ubigeo"
                    class="form-control"
                    maxlength="6"
                    inputmode="numeric"
                    :disabled="!canUpdate || submitGuard.disabled"
                  />
                </div>
                <div class="col-md-4 mt-3 mt-md-0">
                  <label class="form-label form-label-required">Código domicilio fiscal</label>
                  <input
                    v-model="addressTypeCode"
                    class="form-control"
                    maxlength="4"
                    inputmode="numeric"
                    :disabled="!canUpdate || submitGuard.disabled"
                  />
                </div>
                <div class="col-12 mt-3">
                  <label class="form-label form-label-required">Dirección fiscal</label>
                  <input
                    v-model="addressLine1"
                    class="form-control"
                    :disabled="!canUpdate || submitGuard.disabled"
                  />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label">Urbanización</label>
                  <input
                    v-model="urbanization"
                    class="form-control"
                    :disabled="!canUpdate || submitGuard.disabled"
                  />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label form-label-required">Departamento</label>
                  <input
                    v-model="department"
                    class="form-control"
                    :disabled="!canUpdate || submitGuard.disabled"
                  />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label form-label-required">Provincia</label>
                  <input
                    v-model="province"
                    class="form-control"
                    :disabled="!canUpdate || submitGuard.disabled"
                  />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label form-label-required">Distrito</label>
                  <input
                    v-model="district"
                    class="form-control"
                    :disabled="!canUpdate || submitGuard.disabled"
                  />
                </div>
              </div>
            </div>

            <div class="emitter-section">
              <h3 class="card-section-label">Acceso SOL</h3>

              <div class="row gx-3">
                <div class="col-md-5 user-password">
                  <div class="col-12">
                    <div class="secret-field-head">
                      <label
                        class="form-label"
                        :class="{ 'form-label-required': !settings?.solUserConfigured }"
                      >Usuario SOL</label>
                      <span
                        v-if="settings?.solUserConfigured"
                        :class="getStatusBadgeClass('ready')"
                      >
                        Ya configurado
                      </span>
                    </div>
                    <input
                      v-model="solUser"
                      class="form-control"
                      :placeholder="
                        settings?.solUserConfigured
                          ? 'Déjalo vacío para mantener el usuario actual'
                          : ''
                      "
                      :disabled="!canUpdate || submitGuard.disabled"
                    />
                  </div>
                  <div class="col-12 mt-3">
                    <div class="secret-field-head">
                      <label
                        class="form-label"
                        :class="{ 'form-label-required': !settings?.solPasswordConfigured }"
                      >Clave SOL</label>
                      <span
                        v-if="settings?.solPasswordConfigured"
                        :class="getStatusBadgeClass('ready')"
                      >
                        Ya configurado
                      </span>
                    </div>
                    <input
                      v-model="solPassword"
                      type="password"
                      class="form-control"
                      :placeholder="
                        settings?.solPasswordConfigured
                          ? 'Déjalo vacío para mantener la clave actual'
                          : ''
                      "
                      :disabled="!canUpdate || submitGuard.disabled"
                    />
                  </div>
                </div>
                <div class="col-md-7 notes mt-3 mt-md-0">
                  <div class="col-12">
                    <label class="form-label">Notas</label>
                    <textarea
                      v-model="notes"
                      class="form-control"
                      rows="6"
                      :disabled="!canUpdate || submitGuard.disabled"
                    ></textarea>
                  </div>
                </div>
              </div>
            </div>

            <div class="emitter-section">
              <h3 class="card-section-label">Firma digital</h3>

              <div class="row gx-3">
                <div class="col-md-7">
                  <div class="secret-field-head">
                    <label
                      class="form-label"
                      :class="{
                        'form-label-required': !(settings?.certificate.configured && settings?.privateKeyConfigured),
                      }"
                    >Certificado SUNAT (.p12 o .pfx)</label>
                    <span
                      v-if="settings?.certificate.configured && settings?.privateKeyConfigured"
                      :class="getStatusBadgeClass('ready')"
                    >
                      Ya configurado
                    </span>
                  </div>
                  <input
                    :key="certificateInputKey"
                    type="file"
                    class="form-control"
                    accept=".p12,.pfx,application/x-pkcs12"
                    :disabled="!canUpdate || submitGuard.disabled"
                    @change="selectCertificateFile"
                  />
                  <div class="form-text">
                    Selecciona un archivo solo para registrar o reemplazar el certificado actual.
                  </div>
                </div>
                <div class="col-md-5 mt-3 mt-md-0">
                  <label
                    class="form-label"
                    :class="{ 'form-label-required': Boolean(certificateFile) }"
                  >Contraseña del archivo</label>
                  <input
                    v-model="certificatePassword"
                    type="password"
                    class="form-control"
                    autocomplete="new-password"
                    :disabled="!canUpdate || submitGuard.disabled"
                    :placeholder="certificateFile ? 'Contraseña del .p12/.pfx' : ''"
                  />
                </div>
              </div>

              <div class="row gx-3">
                <div class="col-md-8 mt-3">
                  <label class="form-label">Sujeto certificado</label>
                  <input
                    v-model="certificateSubject"
                    class="form-control"
                    disabled
                  />
                </div>
                <div class="col-md-4 mt-3">
                  <label class="form-label">Vence</label>
                  <input
                      v-model="certificateExpiresAt"
                      type="date"
                      class="form-control"
                      disabled
                  />
                </div>
              </div>
            </div>

            <div class="emitter-section">
              <div class="form-check">
                <input
                  id="billing-responsibility"
                  v-model="acceptedResponsibility"
                  class="form-check-input"
                  type="checkbox"
                  :disabled="
                    !canUpdate ||
                    submitGuard.disabled ||
                    Boolean(settings?.acceptedResponsibilityAt)
                  "
                />
                <label
                  class="form-check-label"
                  :class="{ 'form-label-required': !acceptedResponsibility }"
                  for="billing-responsibility"
                >
                  Acepto la responsabilidad de emisión electrónica
                </label>
              </div>
            </div>
          </template>

          <div v-else class="emitter-section">
            <h3 class="card-section-label">Notas</h3>
            <textarea
              v-model="notes"
              class="form-control"
              rows="3"
              :disabled="!canUpdate || submitGuard.disabled"
            ></textarea>
          </div>
        </div>

        <div class="card-actions">
          <button
            class="btn btn-primary-cd"
            :disabled="isLoading || !canUpdate || submitGuard.disabled"
            @click="submitSettings"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.emitter-sections > .emitter-section + .emitter-section {
  padding-top: var(--layout-gap-section);
  border-top: 1px solid var(--color-border);
}

.secret-field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--layout-gap-control);
  margin-bottom: var(--space-2);
}

.secret-field-head .form-label {
  margin-bottom: 0;
}
</style>
