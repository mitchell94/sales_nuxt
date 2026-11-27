<script setup lang="ts">
// imports
import type { Supplier, SupplierUpsertInput } from '~/types/inventory'

// props & emits
const props = defineProps<{
  isOpen: boolean
  supplier: Supplier | null
}>()

const emit = defineEmits<{
  close: []
  saved: []
}>()


// composables
const { createSupplier, updateSupplier } = useInventorySuppliers()

const { success, error, warning, info } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()

const submitGuard = useSubmitGuard()

// data
const supplierId = ref('')
const name = ref('')
const documentNumber = ref('')
const contactName = ref('')
const phone = ref('')
const email = ref('')
const address = ref('')
const isActive = ref(true)

const getPayload = (): SupplierUpsertInput => ({
  name: name.value.trim(),
  documentNumber: documentNumber.value || null,
  contactName: contactName.value || null,
  phone: phone.value || null,
  email: email.value || null,
  address: address.value || null,
  isActive: isActive.value,
})

// functions
const resetForm = () => {
  supplierId.value = ''
  name.value = ''
  documentNumber.value = ''
  contactName.value = ''
  phone.value = ''
  email.value = ''
  address.value = ''
  isActive.value = true
}

const closeForm = () => {
  resetForm()
  emit('close')
}

const submitCreateSupplier = async () => {
  await submitGuard.submit(async () => {
    if (!name.value.trim()) return warning('Nombre es obligatorio')

    try {
      const response = await createSupplier(getPayload())
      if (response.success) {
        resetForm()
        success('Proveedor registrado')
        emit('saved')
      }
    } catch (caughtError) {
      error(getRequestErrorMessage(caughtError, 'No se pudo registrar el proveedor'))
    }
  })
}

const submitUpdateSupplier = async () => {
  await submitGuard.submit(async () => {
    if (!name.value.trim()) return warning('Nombre es obligatorio')

    try {
      const response = await updateSupplier(supplierId.value, getPayload())
      if (response.success) {
        resetForm()
        info('Proveedor actualizado')
        emit('saved')
      }
    } catch (caughtError) {
      error(getRequestErrorMessage(caughtError, 'No se pudo actualizar el proveedor'))
    }
  })
}


// computed
const isEditing = computed(() => Boolean(props.supplier?.id))

// watchers
watch(
  () => [props.isOpen, props.supplier] as const,
  ([isOpen, newValue]) => {
    if (!isOpen) return

    supplierId.value = newValue?.id ?? ''
    name.value = newValue?.name ?? ''
    documentNumber.value = newValue?.documentNumber ?? ''
    contactName.value = newValue?.contactName ?? ''
    phone.value = newValue?.phone ?? ''
    email.value = newValue?.email ?? ''
    address.value = newValue?.address ?? ''
    isActive.value = newValue?.isActive ?? true
  },
  { immediate: true },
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
      aria-labelledby="inventory-supplier-form-title"
    >
      <Transition enter-active-class="modal-enter" appear>
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-body">
              <div id="inventory-supplier-form-title" class="modal-head">
                <h2 class="modal-title">
                  {{ isEditing ? 'Actualizar proveedor' : 'Registrar proveedor' }}
                </h2>
              </div>
              <div class="mt-0">
                <label class="form-label form-label-required">Nombre</label>
                <input v-model="name" type="text" class="form-control" />
              </div>

              <div class="row gx-3">
                <div class="col-md-6 mt-3">
                  <label class="form-label">Documento</label>
                  <input v-model="documentNumber" type="text" class="form-control" />
                </div>
                <div class="col-md-6 mt-3">
                  <label class="form-label">Contacto</label>
                  <input v-model="contactName" type="text" class="form-control" />
                </div>
              </div>

              <div class="row gx-3">
                <div class="col-md-6 mt-3">
                  <label class="form-label">Teléfono</label>
                  <input v-model="phone" type="text" class="form-control" />
                </div>
                <div class="col-md-6 mt-3">
                  <label class="form-label">Email</label>
                  <input v-model="email" type="email" class="form-control" />
                </div>
              </div>

              <div class="mt-3">
                <label class="form-label">Dirección</label>
                <textarea v-model="address" class="form-control" rows="2"></textarea>
              </div>

              <div class="form-check mt-4">
                <input
                  id="supplierIsActive"
                  v-model="isActive"
                  class="form-check-input"
                  type="checkbox"
                />
                <label class="form-check-label" for="supplierIsActive">Activo</label>
              </div>

              <div class="modal-actions">
                <button class="btn btn-out-dark-cd" @click="closeForm">Cancelar</button>
                <button
                  class="btn btn-primary-cd"
                  :disabled="submitGuard.disabled"
                  @click="
                    isEditing ? submitUpdateSupplier() : submitCreateSupplier()
                  "
                >
                  {{ isEditing ? 'Actualizar' : 'Guardar' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>
