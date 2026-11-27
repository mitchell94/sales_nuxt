<script setup lang="ts">
// props & emits
const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

// composables
const { success, warning, error } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const submitGuard = useSubmitGuard()
const { api } = useApi()

// data
const currentPassword = ref<string | null>(null)
const password = ref<string | null>(null)
const passwordRepeat = ref<string | null>(null)

// functions
const resetForm = () => {
  currentPassword.value = null
  password.value = null
  passwordRepeat.value = null
}

const closeModal = () => {
  resetForm()
  emit('close')
}

const changePassword = async () => {
  await submitGuard.submit(async () => {
    if (!currentPassword.value) return warning('La contraseña actual es obligatoria')
    if (!password.value) return warning('La nueva contraseña es obligatoria')
    if (password.value !== passwordRepeat.value) return warning('Las contraseñas no coinciden')

    try {
      const response = await api<{ success: boolean }>('/auth/change-password', {
        method: 'POST',
        body: {
          currentPassword: currentPassword.value,
          password: password.value,
        },
      })

      if (response.success) {
        success('Contraseña actualizada')
        closeModal()
      }
    } catch (caughtError) {
      error(getRequestErrorMessage(caughtError, 'No se pudo cambiar la contraseña'))
    }
  })
}
// computed
const isDisabled = computed(() => {
  return !(currentPassword.value && password.value && passwordRepeat.value)
})

</script>

<template>
  <Teleport to="body">
    <div
      class="modal fade show d-block"
      tabindex="-1"
      v-if="props.isOpen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="changepassword-title"
    >
      <Transition enter-active-class="modal-enter" appear>
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-body">
              <div class="modal-head">
                <h2 class="modal-title" id="changepassword-title">Cambiar contraseña</h2>
              </div>
              <div class="mt-0">
                <label class="form-label form-label-required" for="currentpass-id"
                  >Contraseña actual</label
                >
                <input
                  id="currentpass-id"
                  v-model="currentPassword"
                  type="password"
                  class="form-control"
                  autocomplete="current-password"
                />
              </div>
              <div class="mt-3">
                <label class="form-label form-label-required" for="newpass-id"
                  >Nueva contraseña</label
                >
                <input
                  id="newpass-id"
                  v-model="password"
                  type="password"
                  class="form-control"
                  autocomplete="new-password"
                />
              </div>
              <div class="mt-3">
                <label class="form-label form-label-required" for="repeatpass-id"
                  >Repetir contraseña</label
                >
                <input
                  id="repeatpass-id"
                  v-model="passwordRepeat"
                  type="password"
                  class="form-control"
                  autocomplete="new-password"
                />
              </div>

              <div class="modal-actions">
                <button type="button" class="btn btn-out-dark-cd" @click="closeModal">
                  Cerrar
                </button>
                <button
                  type="button"
                  class="btn btn-primary-cd"
                  :disabled="isDisabled || submitGuard.disabled"
                  @click="changePassword"
                >
                  Cambiar
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>
