<script setup lang="ts">
definePageMeta({
  layout: 'default',
  middleware: 'guest',
})

// composables
useSeoMeta({
  title: 'Crear contraseña',
  robots: 'noindex, nofollow',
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

type ActivationPreview = {
  success: boolean
  business: {
    slug: string
    businessName: string
  }
  user: {
    username: string
    firstName: string
    lastName: string
  }
  expiresAt: string
}

type ActivationResult = {
  success: boolean
  businessSlug: string
  username: string
}

type ApiError = {
  response?: {
    status?: number
    _data?: {
      message?: string
    }
  }
}

const route = useRoute()
const router = useRouter()
const { api } = useApi()
const { getBusinessLoginPath } = useBusinessRoutes()
const activationGuard = useSubmitGuard()

// data
const preview = ref<ActivationPreview | null>(null)
const loading = ref(true)
const password = ref('')
const passwordConfirmation = ref('')
const message = ref('')
const completed = ref(false)
const activationResult = ref<ActivationResult | null>(null)

const fullName = computed(() => {
  const user = preview.value?.user
  return [user?.firstName, user?.lastName].filter(Boolean).join(' ')
})

// functions
const loadPreview = async () => {
  loading.value = true
  message.value = ''

  if (!token.value) {
    message.value = 'El enlace de activación no contiene un token válido.'
    loading.value = false
    return
  }

  try {
    preview.value = await api<ActivationPreview>('/auth/activation', {
      auth: false,
      query: { token: token.value },
    })
  } catch (error) {
    const normalizedError = error as ApiError
    message.value =
      normalizedError.response?._data?.message ||
      'El enlace de activación no es válido o ya expiró.'
  } finally {
    loading.value = false
  }
}

const activateAccount = async () => {
  await activationGuard.submit(async () => {
    message.value = ''

    if (password.value.length < 8) {
      message.value = 'La contraseña debe tener al menos 8 caracteres.'
      return
    }

    if (password.value !== passwordConfirmation.value) {
      message.value = 'Las contraseñas no coinciden.'
      return
    }

    try {
      const result = await api<ActivationResult>('/auth/activation', {
        method: 'POST',
        auth: false,
        body: {
          token: token.value,
          password: password.value,
        },
      })

      completed.value = true
      activationResult.value = result
      password.value = ''
      passwordConfirmation.value = ''
      message.value = 'Contraseña creada correctamente.'

      setTimeout(() => {
        router.push(getBusinessLoginPath(result.businessSlug || businessSlug.value))
      }, 1200)
    } catch (error) {
      const normalizedError = error as ApiError
      message.value =
        normalizedError.response?._data?.message ||
        'No se pudo crear la contraseña. Solicita un nuevo enlace.'
    }
  })
}

// computed
const token = computed(() => String(route.query.token || '').trim())
const businessSlug = computed(() => String(route.params.slug || '').trim())
// lifecycle
onMounted(loadPreview)
</script>

<template>
  <main class="activation-page">
    <div class="activation-shell">
      <section class="activation-aside" aria-label="Sistema de ventas">
        <div class="activation-brand">
          <span class="activation-brand-name" role="img" aria-label="Sistema de ventas">Sistema de ventas</span>
        </div>
        <div class="activation-aside-copy">
          <span class="activation-eyebrow">
            <span class="las la-shield-alt" aria-hidden="true"></span>
            Acceso seguro
          </span>
          <h2>Tu negocio, siempre cerca.</h2>
          <p>Crea una contraseña para activar tu acceso al sistema.</p>
        </div>
        <span class="activation-aside-footer">Sistema de ventas</span>
        <div class="activation-decoration" aria-hidden="true">
          <span class="activation-orbit activation-orbit-one"></span>
          <span class="activation-orbit activation-orbit-two"></span>
          <span class="activation-brand-mark las la-store"></span>
        </div>
      </section>

      <section class="activation-card" aria-labelledby="activation-title">
        <div class="activation-card-topline">
          <span class="activation-step-icon las la-key" aria-hidden="true"></span>
          <span>Activación de cuenta</span>
        </div>

        <div v-if="preview" class="account-summary">
          <span class="account-summary-icon las la-store" aria-hidden="true"></span>
          <div class="account-summary-copy">
            <span class="account-summary-label">Negocio</span>
            <strong>{{ preview.business.businessName }}</strong>
            <small>{{ fullName || preview.user.username }}</small>
          </div>
        </div>

        <div class="activation-heading">
          <h1 id="activation-title">Crear contraseña</h1>
          <p>Define una contraseña segura para ingresar al sistema.</p>
        </div>

        <div v-if="loading" class="activation-status" role="status">
          <span class="las la-circle-notch la-spin" aria-hidden="true"></span>
          Validando enlace...
        </div>

        <form v-else-if="preview && !completed" class="activation-form" @submit.prevent="activateAccount">
          <div class="field-container">
            <label for="activation-password" class="form-label-required">Nueva contraseña</label>
            <div class="field-control-wrap">
              <span class="field-icon las la-lock" aria-hidden="true"></span>
              <input
                id="activation-password"
                v-model="password"
                type="password"
                class="form-control form-control-lg"
                autocomplete="new-password"
              />
            </div>
            <small class="field-help">Debe tener al menos 8 caracteres.</small>
          </div>

          <div class="field-container">
            <label for="activation-password-confirmation" class="form-label-required">Confirmar contraseña</label>
            <div class="field-control-wrap">
              <span class="field-icon las la-lock" aria-hidden="true"></span>
              <input
                id="activation-password-confirmation"
                v-model="passwordConfirmation"
                type="password"
                class="form-control form-control-lg"
                autocomplete="new-password"
              />
            </div>
          </div>

          <p v-if="message" class="activation-message" role="alert">
            <span class="las la-exclamation-circle" aria-hidden="true"></span>
            {{ message }}
          </p>

          <button type="submit" class="btn btn-lg btn-primary-cd w-100 activation-submit" :disabled="activationGuard.disabled">
            <span
              :class="activationGuard.disabled ? 'las la-circle-notch la-spin' : 'las la-check'"
              aria-hidden="true"
            ></span>
            {{ activationGuard.disabled ? 'Guardando…' : 'Crear contraseña' }}
            <span v-if="!activationGuard.disabled" class="las la-arrow-right activation-submit-arrow" aria-hidden="true"></span>
          </button>
        </form>

        <div v-else-if="completed" class="activation-status success" role="status">
          <span class="las la-check-circle activation-status-icon" aria-hidden="true"></span>
          <strong>Contraseña creada correctamente.</strong>
          <p>Serás redirigido al inicio de sesión...</p>
          <div class="account-result">
            <span>Usuario de acceso</span>
            <strong>{{ activationResult?.username || preview?.user.username }}</strong>
            <span>Negocio</span>
            <strong>{{ activationResult?.businessSlug || businessSlug }}</strong>
          </div>
        </div>

        <div v-else class="activation-message activation-message-error" role="alert">
          <span class="las la-exclamation-circle" aria-hidden="true"></span>
          {{ message }}
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.activation-page {
  --activation-brand-ink: var(--color-on-primary);
  display: grid;
  place-items: center;
  width: 100%;
  min-height: 100vh;
  padding: clamp(1rem, 4vw, 3rem);
  background:
    radial-gradient(ellipse at 12% 8%, color-mix(in srgb, var(--color-primary) 11%, transparent), transparent 38%),
    radial-gradient(ellipse at 90% 95%, color-mix(in srgb, var(--color-secondary) 9%, transparent), transparent 36%),
    var(--color-background);
}

.activation-shell {
  display: grid;
  grid-template-columns: minmax(17rem, 0.88fr) minmax(23rem, 1.12fr);
  width: min(100%, 66rem);
  min-height: 42rem;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: 1.5rem;
  background: var(--color-surface);
  box-shadow: 0 28px 80px color-mix(in srgb, var(--color-dark) 14%, transparent);
}

.activation-aside {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: clamp(2rem, 4vw, 3.5rem);
  overflow: hidden;
  color: var(--activation-brand-ink);
  background: var(--gradient-primary);
  isolation: isolate;
}

.activation-brand,
.activation-aside-copy,
.activation-aside-footer {
  position: relative;
  z-index: 1;
}

.activation-brand-name {
  display: inline-block;
  width: min(11rem, 100%);
  color: var(--activation-brand-ink);
  font-size: 1.35rem;
  font-weight: 750;
}

.activation-aside-copy {
  margin-block: auto;
  padding-block: 4rem;
}

.activation-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  margin-bottom: 1.1rem;
  color: color-mix(in srgb, var(--activation-brand-ink) 80%, transparent);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.activation-aside-copy h2 {
  max-width: 22rem;
  margin: 0 0 1rem;
  color: var(--activation-brand-ink);
  font-size: clamp(2rem, 3.7vw, 3.2rem);
  font-weight: 700;
  letter-spacing: -0.045em;
  line-height: 1.08;
}

.activation-aside-copy p {
  max-width: 23rem;
  margin: 0;
  color: color-mix(in srgb, var(--activation-brand-ink) 78%, transparent);
  font-size: 0.98rem;
  line-height: 1.7;
}

.activation-aside-footer {
  color: color-mix(in srgb, var(--activation-brand-ink) 68%, transparent);
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.activation-decoration {
  position: absolute;
  z-index: -1;
  right: -5rem;
  bottom: 2rem;
  width: 20rem;
  height: 20rem;
  color: color-mix(in srgb, var(--activation-brand-ink) 20%, transparent);
}

.activation-orbit {
  position: absolute;
  inset: 0;
  border: 1px solid currentColor;
  border-radius: 50%;
}

.activation-orbit-one {
  transform: scale(0.72) rotate(-24deg);
}

.activation-orbit-two {
  transform: scale(1) rotate(34deg);
}

.activation-brand-mark {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 7rem;
}

.activation-card {
  align-self: center;
  width: min(100%, 34rem);
  margin-inline: auto;
  padding: clamp(2rem, 5vw, 4.25rem);
}

.activation-card-topline {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  color: var(--color-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.activation-step-icon {
  display: grid;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border-radius: 0.65rem;
  background: var(--color-brand-soft);
  color: var(--color-primary);
  font-size: 0.95rem;
}

.account-summary {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  margin-bottom: 2rem;
  padding: 0.85rem 1rem;
  border: 1px solid var(--color-brand-border);
  border-radius: var(--surface-radius-sm);
  background: var(--color-brand-soft);
}

.account-summary-icon {
  display: grid;
  flex: 0 0 2.4rem;
  width: 2.4rem;
  height: 2.4rem;
  place-items: center;
  border-radius: 0.7rem;
  background: var(--color-surface);
  color: var(--color-primary);
  font-size: 1.1rem;
}

.account-summary-copy {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 0.1rem;
}

.account-summary-label,
.account-result span {
  color: var(--color-text-muted);
  font-size: 0.69rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

.account-summary-copy strong,
.account-result strong {
  overflow-wrap: anywhere;
  color: var(--color-text-strong);
  font-size: 0.9rem;
}

.account-summary-copy small {
  color: var(--color-text-muted);
  font-size: 0.8rem;
}

.activation-heading {
  margin-bottom: 1.75rem;
}

.activation-heading h1 {
  margin: 0 0 0.45rem;
  color: var(--color-text-strong);
  font-size: clamp(1.65rem, 3vw, 2rem);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.15;
}

.activation-heading p {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.92rem;
  line-height: 1.55;
}

.activation-form {
  display: grid;
  gap: 1.35rem;
}

.field-container {
  min-width: 0;
}

.field-container label {
  display: block;
  margin-bottom: 0.48rem;
  color: var(--color-text-strong);
  font-size: 0.82rem;
  font-weight: 700;
}

.field-control-wrap {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 3.35rem;
  padding: 0 0.9rem;
  border: 1px solid var(--field-border);
  border-radius: var(--field-radius);
  background: var(--field-bg);
  box-shadow: var(--field-shadow);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.field-control-wrap:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 0.22rem var(--color-focus-ring), var(--field-shadow-focus);
}

.field-icon {
  flex: 0 0 auto;
  color: var(--color-text-muted);
  font-size: 1rem;
}

.field-control-wrap input,
.field-control-wrap input:focus {
  min-width: 0;
  min-height: 0;
  padding: 0;
  border: 0 !important;
  border-radius: 0;
  background: transparent;
  box-shadow: none !important;
  color: var(--color-text);
}

.field-help {
  display: block;
  margin-top: 0.4rem;
  color: var(--color-text-muted);
  font-size: 0.76rem;
}

.activation-submit {
  gap: 0.55rem;
  margin-top: 0.15rem;
  text-transform: none;
}

.activation-submit-arrow {
  margin-left: auto;
}

.activation-message {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  margin: 0;
  padding: 0.8rem 0.9rem;
  border: 1px solid var(--color-error-border);
  border-radius: var(--field-radius);
  background: var(--color-error-soft);
  color: var(--color-error-hover);
  font-size: 0.82rem;
  line-height: 1.5;
}

.activation-message .las {
  flex: 0 0 auto;
  margin-top: 0.1rem;
}

.activation-status {
  display: grid;
  justify-items: center;
  gap: 0.65rem;
  padding: 1.25rem;
  border: 1px solid var(--color-border);
  border-radius: var(--field-radius);
  color: var(--color-text-muted);
  background: var(--color-surface-muted);
  text-align: center;
}

.activation-status.success {
  border-color: color-mix(in srgb, var(--color-success) 35%, var(--color-border));
  color: var(--color-success-hover);
  background: color-mix(in srgb, var(--color-success) 8%, var(--color-surface));
}

.activation-status-icon {
  font-size: 2rem;
}

.activation-status p {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.85rem;
}

.account-result {
  display: grid;
  justify-items: start;
  gap: 0.25rem;
  width: 100%;
  margin-top: 0.5rem;
  padding-top: 0.8rem;
  border-top: 1px solid var(--color-border);
}

@media (max-width: 767.98px) {
  .activation-page {
    min-height: 100vh;
    padding: 1rem;
  }

  .activation-shell {
    grid-template-columns: minmax(0, 1fr);
    width: min(100%, 31rem);
    min-height: 0;
    border-radius: 1.2rem;
  }

  .activation-aside {
    min-height: 13rem;
    padding: 1.5rem;
  }

  .activation-brand-name {
    width: 8.5rem;
  }

  .activation-aside-copy {
    margin: 2rem 0 0;
    padding: 0;
  }

  .activation-aside-copy h2 {
    margin-bottom: 0.55rem;
    font-size: 1.7rem;
  }

  .activation-aside-copy p,
  .activation-aside-footer {
    display: none;
  }

  .activation-decoration {
    right: -7rem;
    bottom: -8rem;
    width: 18rem;
    height: 18rem;
  }

  .activation-brand-mark {
    font-size: 5rem;
  }

  .activation-card {
    width: 100%;
    padding: 1.5rem;
  }
}
</style>
