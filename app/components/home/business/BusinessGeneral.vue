<script setup lang="ts">
// imports
import TimePickerMinimal from '~/components/home/TimePickerMinimal.vue'
import type { BusinessProfile, BusinessHours, BusinessProfileUpdateInput } from '~/types/business'
import { getDefaultPdfBrandColor } from '~/utils/pdfBrand'

// composables
const API_URL = useRuntimeConfig().public.API_URL

const { toSeconds, formatTime, isBefore: isTimeBefore } = useTime()
const { success, warning, error } = useToast()
const { getBusinessProfile, updateBusinessProfile, updateBusinessLogo } = useBusinessProfile()
const { canAny } = useAuthorization()
const { withBusinessSlug } = useBusinessRoutes()
const { getRequestErrorMessage } = useRequestFeedback()

// stores
const authStore = useAuthStore()

// data
const business = ref<BusinessProfile | null>(null)
const businessName = ref<string>('')
const address = ref<string>('')
const brandColor = ref<string>('')
const logo = ref<File | string | null>(null)
const phone = ref<string>('')
const whatsapp = ref<string>('')
const email = ref<string>('')
const startTime = ref<string>('')
const endTime = ref<string>('')
const officeHours = ref<BusinessHours[]>([])
const previewUrl = ref<string | null>(null)
const isDisabledRange = ref<boolean>(false)
const officeHourKeys = new WeakMap<object, number>()
let nextOfficeHourKey = 0

// functions
const getOfficeHourKey = (officeHour: BusinessHours) => {
  const currentKey = officeHourKeys.get(officeHour)
  if (currentKey !== undefined) return currentKey

  const nextKey = nextOfficeHourKey++
  officeHourKeys.set(officeHour, nextKey)
  return nextKey
}

const addOfficeHour = () => {
  if (!startTime.value || !endTime.value) {
    warning('Completa la hora de inicio y la hora de fin')
    return
  }

  if (!isTimeBefore(startTime.value, endTime.value)) {
    warning('La hora de fin debe ser mayor que la hora de inicio')
    return
  }

  officeHours.value.push({
    startTime: startTime.value,
    endTime: endTime.value,
  })

  officeHours.value.sort(
    (a: { startTime: string }, b: { startTime: string }) =>
      toSeconds(a.startTime) - toSeconds(b.startTime),
  )

  startTime.value = '00:00:00'
  endTime.value = '00:00:00'
}

const deleteOfficeHour = (index: number) => {
  officeHours.value.splice(index, 1)
}

const setPreviewUrl = (nextUrl: string | null) => {
  if (previewUrl.value?.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value)
  }

  previewUrl.value = nextUrl
}

const loadBusinessProfile = async () => {
  if (!canSeeBusinessProfile.value) {
    business.value = null
    officeHours.value = []
    setPreviewUrl(null)
    return
  }

  officeHours.value = []
  const response = await getBusinessProfile()

  if (response) {
    business.value = response.business
  }
}

const submitUpdateLogo = async () => {
  if (!(logo.value instanceof File)) return

  const response = await updateBusinessLogo(logo.value)
  if (response.success) {
    success('Logo actualizado')
    await loadBusinessProfile()
  }
}

const submitUpdateBusiness = async () => {
  const errors: string[] = []

  if (!businessName.value) errors.push('El nombre es obligatorio')
  if (!address.value) errors.push('La dirección es obligatoria')
  if (!phone.value) errors.push('El teléfono es obligatorio')
  if (!whatsapp.value) errors.push('El whatsapp es obligatorio')
  if (!email.value) errors.push('El email es obligatorio')
  if (!officeHours.value.length) errors.push('La disponibilidad es obligatoria')
  if (errors[0]) return warning(errors[0])

  try {
    const payload: BusinessProfileUpdateInput = {
      businessName: businessName.value,
      address: address.value,
      brandColor: brandColor.value,
      phone: phone.value,
      whatsapp: whatsapp.value,
      email: email.value,
      officeHours: officeHours.value,
    }
    const response = await updateBusinessProfile(payload)

    if (response.success) {
      await submitUpdateLogo()
      success('Datos del negocio actualizados')
      await loadBusinessProfile()
    }
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo actualizar el negocio'))
  }
}

const openSubscription = async () => {
  await navigateTo(withBusinessSlug('/home/subscription'))
}

const onFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]

  if (file) {
    logo.value = file
    setPreviewUrl(URL.createObjectURL(file))
    return
  }

  logo.value = null
  setPreviewUrl(null)
}

// computed
const canSeeBusinessProfile = computed(() =>
  canAny(['business-profile.show', 'business-profile.update', 'business-profile.update-logo']),
)
const canManageBusinessGeneral = computed(() => canAny(['business-profile.update']))
const canManageBusinessLogo = computed(() => canAny(['business-profile.update-logo']))
const canManageSubscription = computed(() =>
  authStore.profiles.some((profile) => profile.profile === 'administrator'),
)

const isDisabled = computed(() => {
  return !(
    businessName.value &&
    address.value &&
    phone.value &&
    whatsapp.value &&
    email.value &&
    officeHours.value.length
  )
})

// watchers
watch(business, (newValue) => {
  businessName.value = newValue?.businessName ?? ''
  address.value = newValue?.address ?? ''
  brandColor.value = newValue?.brandColor ?? getDefaultPdfBrandColor()
  phone.value = newValue?.phone ?? ''
  whatsapp.value = newValue?.whatsapp ?? ''
  email.value = newValue?.email ?? ''
  officeHours.value = newValue?.officeHours ?? []
  logo.value = newValue?.logo ?? null

  if (newValue?.logo) {
    setPreviewUrl(`${API_URL}/files/businesses/business${newValue.id}/${newValue.logo}`)
    return
  }

  setPreviewUrl(null)
})

watch([startTime, endTime], ([newStartTime, newEndTime]: string[]) => {
  if (!newStartTime || !newEndTime) return

  if (!isTimeBefore(newStartTime, newEndTime)) {
    isDisabledRange.value = true
    if (newStartTime !== '00:00:00' && newEndTime !== '00:00:00') {
      warning({ title: 'Hora de fin debe ser mayor que Hora de inicio', timer: 1500 })
    }
  } else {
    isDisabledRange.value = false
  }
})

// lifecycle
onMounted(() => {
  if (canSeeBusinessProfile.value) {
    loadBusinessProfile()
  }
})

onBeforeUnmount(() => {
  setPreviewUrl(null)
})
</script>

<template>
  <div v-if="canSeeBusinessProfile" class="section-container">
    <div v-if="canManageSubscription" class="card subscription-card">
      <div class="card-body d-flex flex-wrap justify-content-between align-items-start gap-3">
        <div>
          <div class="section-eyebrow">CUENTA</div>
          <h2 class="section-heading mb-1">Suscripción del negocio</h2>
          <p class="text-muted mb-0">
            Revisa el plan, vencimientos, pagos e historial de facturación.
          </p>
        </div>
        <button class="btn btn-primary-cd" type="button" @click="openSubscription">
          Ver suscripción
        </button>
      </div>
    </div>

    <div class="card card-form">
      <div class="card-body">
        <div class="business-general-content">
          <div class="row gx-3">
            <div class="col-md-6">
              <div class="image">
                <label class="form-label">Logo</label>
                <input
                  type="file"
                  class="form-control form-control-file"
                  @change="onFileChange"
                  accept="image/*"
                  :disabled="!canManageBusinessLogo"
                />
                <div v-if="previewUrl" class="image-preview mt-3">
                  <img
                    :src="previewUrl"
                    alt="Vista previa"
                    class="preview-img"
                    crossorigin="anonymous"
                  />
                </div>
              </div>
            </div>

            <div class="col-md-6 mt-3 mt-md-0">
              <div>
                <label class="form-label form-label-required">Nombre comercial</label>
                <input type="text" class="form-control"  :disabled="!canManageBusinessGeneral" v-model="businessName" />
              </div>
              <div class="mt-3">
                <label class="form-label form-label-required">Dirección</label>
                <input type="text" class="form-control" :disabled="!canManageBusinessGeneral" v-model="address" />
              </div>
              <div class="mt-3">
                <label class="form-label form-label-required" for="business-brand-color">Color de identidad</label>
                <div class="d-flex align-items-center gap-2">
                  <input
                    id="business-brand-color"
                    v-model="brandColor"
                    class="form-control form-control-color"
                    type="color"
                    title="Seleccionar color de identidad"
                    :disabled="!canManageBusinessGeneral"
                  />
                  <span class="small text-muted">{{ brandColor }}</span>
                </div>
                <div class="form-text">Se utilizará en recetas y representaciones PDF.</div>
              </div>
              <div class="mt-3">
                <label class="form-label form-label-required">Teléfono</label>
                <input type="text" class="form-control" :disabled="!canManageBusinessGeneral" v-model="phone" />
              </div>
              <div class="mt-3">
                <label class="form-label form-label-required">Whatsapp</label>
                <input type="text" class="form-control" :disabled="!canManageBusinessGeneral" v-model="whatsapp" />
              </div>
              <div class="mt-3">
                <label class="form-label form-label-required">Email</label>
                <input type="text" class="form-control" :disabled="!canManageBusinessGeneral" v-model="email" />
              </div>
            </div>
          </div>

          <section>
            <div class="card-head">
              <h2 class="card-title">Horario de atención</h2>
            </div>

            <div class="row gx-3">
              <div class="col-md-4" v-if="canManageBusinessGeneral">
                <div class="mt-0">
                  <label class="form-label form-label-required">Desde</label>
                  <TimePickerMinimal v-model="startTime" />
                </div>
                <div class="mt-3">
                  <label class="form-label form-label-required">Hasta</label>
                  <TimePickerMinimal v-model="endTime" />
                </div>
                <button
                  v-if="canManageBusinessGeneral"
                  class="btn btn-out-secondary-cd mt-3"
                  :disabled="isDisabledRange"
                  @click="addOfficeHour"
                >
                  <span class="las la-plus me-1" aria-hidden="true"></span>
                  Añadir
                </button>
              </div>

              <div
                :class="canManageBusinessGeneral ? 'col-md-8 mt-3 mt-md-0' : 'col-12'"
              >
                <div class="table-responsive">
                  <table class="table table-sm table-bordered cd-data-table">
                    <thead class="table-light">
                      <tr>
                        <th>DESDE</th>
                        <th>HASTA</th>
                        <th v-if="canManageBusinessGeneral">BORRAR</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(range, index) in officeHours" :key="getOfficeHourKey(range)">
                        <td>{{ formatTime(range.startTime) }}</td>
                        <td>{{ formatTime(range.endTime) }}</td>
                        <td v-if="canManageBusinessGeneral">
                          <button
                            class="btn btn-sm btn-out-error-cd"
                            title="Eliminar horario"
                            aria-label="Eliminar horario"
                            @click="deleteOfficeHour(index)"
                          >
                            <i class="las la-ban" aria-hidden="true"></i>
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div class="card-actions" v-if="canManageBusinessGeneral">
              <button class="btn btn-primary-cd" :disabled="isDisabled" @click="submitUpdateBusiness">
                Guardar
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.business-general-content {
  display: grid;
  gap: var(--layout-gap-section);
}

.section-eyebrow {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
}

.section-heading {
  font-size: 1.15rem;
  font-weight: 700;
}

.image-preview {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem;
  background-color: var(--color-surface-muted);
  border-radius: var(--field-radius);
  border: 1px solid var(--color-border);
}

.preview-img {
  max-width: 100%;
  max-height: 300px;
  object-fit: contain;
  border-radius: var(--field-radius);
}
</style>
