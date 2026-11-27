<script setup lang="ts">
import type { SuggestionCategory } from '~/types/suggestion'

const props = defineProps<{ isOpen: boolean }>()
const emit = defineEmits<{ close: [] }>()
const route = useRoute()
const { createSuggestion } = useSuggestion()
const { success, error } = useToast()

const category = ref<SuggestionCategory>('suggestion')
const message = ref('')
const allowContact = ref(false)
const contactEmail = ref('')
const submitting = ref(false)

const close = () => {
  if (submitting.value) return
  emit('close')
}

const submit = async () => {
  if (!message.value.trim()) {
    error('Escribe tu sugerencia o problema')
    return
  }
  if (allowContact.value && !contactEmail.value.trim()) {
    error('Ingresa un correo para que podamos contactarte')
    return
  }

  submitting.value = true
  try {
    await createSuggestion({
      category: category.value,
      message: message.value.trim(),
      sourceModule: route.path,
      allowContact: allowContact.value,
      contactEmail: allowContact.value ? contactEmail.value.trim() : null,
    })
    success('Gracias. Tu mensaje fue enviado.')
    message.value = ''
    category.value = 'suggestion'
    allowContact.value = false
    contactEmail.value = ''
    emit('close')
  } catch (err: any) {
    error(err?.data?.message || 'No se pudo enviar el mensaje')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.isOpen"
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="suggestion-title"
      @click.self="close"
    >
      <Transition enter-active-class="modal-enter" appear>
        <div class="modal-dialog modal-lg modal-dialog-centered">
          <div class="modal-content">
            <form @submit.prevent="submit">
              <div class="modal-body">
                <div class="modal-head">
                  <div>
                    <h2 id="suggestion-title" class="modal-title mb-0">Enviar sugerencia</h2>
                    <p class="text-muted small mt-1 mb-0">Ayúdanos a mejorar la plataforma.</p>
                  </div>
                  <button class="btn-close" type="button" aria-label="Cerrar" @click="close"></button>
                </div>

                <div class="mt-3">
                  <label class="form-label form-label-required" for="suggestion-category">Tipo de mensaje</label>
                  <select id="suggestion-category" v-model="category" class="form-select">
                    <option value="suggestion">Sugerencia</option>
                    <option value="problem">Problema</option>
                    <option value="other">Otro</option>
                  </select>
                </div>

                <div class="mt-3">
                  <label class="form-label form-label-required" for="suggestion-message">Mensaje</label>
                  <textarea
                    id="suggestion-message"
                    v-model="message"
                    class="form-control"
                    rows="5"
                    maxlength="5000"
                    required
                    placeholder="Cuéntanos qué podríamos mejorar…"
                  ></textarea>
                  <div class="form-text text-end">{{ message.length }}/5000</div>
                </div>

                <div class="alert alert-info mt-3 mb-0" role="note">
                  No incluyas datos personales de clientes. La sugerencia se asociará a tu negocio; tu nombre y correo solo se compartirán si autorizas el contacto.
                </div>

                <div class="form-check mt-3">
                  <input id="suggestion-contact" v-model="allowContact" class="form-check-input" type="checkbox">
                  <label class="form-check-label" for="suggestion-contact">Acepto que me contacten para dar seguimiento</label>
                </div>
                <div v-if="allowContact" class="mt-3">
                  <label class="form-label form-label-required" for="suggestion-email">Correo de contacto</label>
                  <input
                    id="suggestion-email"
                    v-model="contactEmail"
                    class="form-control"
                    type="email"
                    maxlength="255"
                    required
                    autocomplete="email"
                    placeholder="nombre@correo.com"
                  >
                  <div class="form-text">Tu nombre y correo se compartirán con el equipo de soporte.</div>
                </div>

                <div class="modal-actions">
                  <button class="btn btn-out-dark-cd" type="button" :disabled="submitting" @click="close">Cancelar</button>
                  <button class="btn btn-primary-cd" type="submit" :disabled="submitting || !message.trim()">
                    <span v-if="submitting" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                    {{ submitting ? 'Enviando...' : 'Enviar' }}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>
