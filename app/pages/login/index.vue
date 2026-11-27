<script setup lang="ts">
definePageMeta({
  layout: 'default',
  middleware: 'guest',
})

// composables
useSeoMeta({
  title: 'Admin | Login',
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

const router = useRouter()
const route = useRoute()
const { loginSession } = useAuthSession()
const { getBusinessHomePath } = useBusinessRoutes()
const { saveLastBusinessSlug } = useBusinessSlugMemory()

// stores
const authStore = useAuthStore()

// data
let username = ref('')
let password = ref('')
let message = ref('nothing')
const loginGuard = useSubmitGuard()
// functions
const login = async () => {
  await loginGuard.submit(async () => {
    if (!username.value || !password.value) {
      message.value = 'Por favor, ingresa usuario y contraseña'
      return
    }

    try {
      if (!businessSlug.value) {
        message.value = 'No se encontró el código del negocio.'
        return
      }

      await loginSession(businessSlug.value, username.value, password.value)
    } catch (error) {
      const normalizedError = error as LoginError
      authStore.clear()

      if (normalizedError.message === 'API_URL_MISSING') {
        message.value = 'Falta configurar la URL del API para iniciar sesión.'
      } else if (normalizedError.response?.status === 401) {
        message.value = 'Usuario o contraseña incorrectos.'
      } else {
        message.value = 'Ocurrió un error en el servidor. Inténtalo más tarde.'
      }
      return
    }

    try {
      await router.push(getBusinessHomePath(businessSlug.value))
    } catch {
      authStore.clear()
    } finally {
      username.value = ''
      password.value = ''
    }
  })
}
// computed
const businessSlug = computed(() => String(route.params.slug || '').trim())

type LoginError = {
  message?: string
  response?: {
    status?: number
  }
}

// lifecycle
onMounted(() => {
  if (businessSlug.value) {
    saveLastBusinessSlug(businessSlug.value)
  }
})

</script>

<template>
  <main class="auth-page login-page">
    <div class="auth-shell">
      <section class="auth-aside" aria-label="Sistema de ventas">
        <div class="auth-brand">
          <span
            class="auth-brand-name"
            role="img"
            aria-label="Sistema de ventas"
          >Sistema de ventas</span>
        </div>
        <div class="auth-aside-copy">
          <span class="auth-eyebrow">
            <span class="las la-store" aria-hidden="true"></span>
            Plataforma de ventas
          </span>
          <h2>Tu negocio,<br>en buenas manos.</h2>
          <p>Accede a tu espacio de trabajo y continúa con la gestión de tus ventas.</p>
        </div>
        <div class="auth-aside-decoration" aria-hidden="true">
          <span class="auth-orbit auth-orbit-one"></span>
          <span class="auth-orbit auth-orbit-two"></span>
          <span class="auth-brand-mark las la-shopping-basket"></span>
        </div>
        <span class="auth-aside-footer">Sistema de ventas</span>
      </section>

      <section class="login-card" aria-labelledby="login-title">
        <div class="login-card-topline">
          <span class="login-step-icon las la-lock" aria-hidden="true"></span>
          <span>Acceso seguro</span>
        </div>

        <div class="business-context-card">
          <span class="business-context-icon las la-store" aria-hidden="true"></span>
          <div class="business-context-card-copy">
            <span class="business-context-card-label">Negocio seleccionado</span>
            <strong>{{ businessSlug }}</strong>
          </div>
          <NuxtLink to="/b" class="business-context-card-link">Cambiar</NuxtLink>
        </div>

        <div class="login-heading">
          <h1 id="login-title">Te damos la bienvenida</h1>
          <p>Ingresa tus credenciales para continuar.</p>
        </div>

        <form class="login-form" @submit.prevent="login">
          <div class="field-container">
            <label for="label-user" class="form-label-required">Usuario</label>
            <div class="field-control-wrap">
              <span class="field-icon las la-user" aria-hidden="true"></span>
              <input
                id="label-user"
                v-model="username"
                type="text"
                class="form-control form-control-lg"
                autocomplete="username"
              />
            </div>
          </div>

          <div class="field-container">
            <label for="label-pass" class="form-label-required">Contraseña</label>
            <div class="field-control-wrap">
              <span class="field-icon las la-key" aria-hidden="true"></span>
              <input
                id="label-pass"
                v-model="password"
                type="password"
                class="form-control form-control-lg"
                autocomplete="current-password"
              />
            </div>
          </div>

          <button
            type="submit"
            class="btn btn-lg btn-primary-cd w-100 login-submit"
            :disabled="loginGuard.disabled"
          >
            <span
              v-if="loginGuard.disabled"
              class="las la-circle-notch la-spin"
              aria-hidden="true"
            ></span>
            <span v-else class="las la-sign-in-alt" aria-hidden="true"></span>
            {{ loginGuard.disabled ? 'Ingresando…' : 'Ingresar' }}
            <span
              v-if="!loginGuard.disabled"
              class="las la-arrow-right login-submit-arrow"
              aria-hidden="true"
            ></span>
          </button>
        </form>

        <p v-if="message !== 'nothing'" class="login-message" role="alert">
          <span class="las la-exclamation-circle" aria-hidden="true"></span>
          {{ message }}
        </p>
        <p class="login-help">Si tienes problemas para ingresar, comunícate con la persona administradora de tu negocio.</p>
      </section>
    </div>
  </main>
</template>

<style scoped>
.auth-page {
  --auth-brand-ink: var(--color-on-primary);
  display: grid;
  place-items: center;
  width: 100%;
  min-height: 100vh;
  padding: clamp(1rem, 4vw, 3rem);
  overflow: hidden;
  background:
    radial-gradient(ellipse at 12% 8%, color-mix(in srgb, var(--color-primary) 11%, transparent), transparent 38%),
    radial-gradient(ellipse at 90% 95%, color-mix(in srgb, var(--color-secondary) 9%, transparent), transparent 36%),
    var(--color-background);
}

.auth-shell {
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

.auth-aside {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: clamp(2rem, 4vw, 3.5rem);
  overflow: hidden;
  color: var(--auth-brand-ink);
  background: var(--gradient-primary);
  isolation: isolate;
}

.auth-brand,
.auth-aside-copy,
.auth-aside-footer {
  position: relative;
  z-index: 1;
}

.auth-brand-name {
  display: inline-block;
  width: min(11rem, 100%);
  color: var(--auth-brand-ink);
  font-size: 1.45rem;
  font-weight: 750;
}

.auth-aside-copy {
  margin-block: auto;
  padding-block: 4rem;
}

.auth-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  margin-bottom: 1.1rem;
  color: color-mix(in srgb, var(--auth-brand-ink) 80%, transparent);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.auth-eyebrow .las {
  font-size: 1rem;
}

.auth-aside-copy h2 {
  max-width: 22rem;
  margin: 0 0 1rem;
  color: var(--auth-brand-ink);
  font-size: clamp(2rem, 3.7vw, 3.2rem);
  font-weight: 700;
  letter-spacing: -0.045em;
  line-height: 1.08;
}

.auth-aside-copy p {
  max-width: 23rem;
  margin: 0;
  color: color-mix(in srgb, var(--auth-brand-ink) 78%, transparent);
  font-size: 0.98rem;
  line-height: 1.7;
}

.auth-aside-footer {
  color: color-mix(in srgb, var(--auth-brand-ink) 68%, transparent);
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.auth-aside-decoration {
  position: absolute;
  z-index: -1;
  right: -5rem;
  bottom: 2rem;
  width: 20rem;
  height: 20rem;
  color: color-mix(in srgb, var(--auth-brand-ink) 20%, transparent);
}

.auth-orbit {
  position: absolute;
  inset: 0;
  border: 1px solid currentColor;
  border-radius: 50%;
}

.auth-orbit-one {
  transform: scale(0.72) rotate(-24deg);
}

.auth-orbit-two {
  transform: scale(1) rotate(34deg);
}

.auth-brand-mark {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 7rem;
}

.login-card {
  align-self: center;
  width: min(100%, 34rem);
  margin-inline: auto;
  padding: clamp(2rem, 5vw, 4.25rem);
}

.login-card-topline {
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

.login-step-icon {
  display: grid;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border-radius: 0.65rem;
  background: var(--color-brand-soft);
  color: var(--color-primary);
  font-size: 0.95rem;
}

.business-context-card {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  margin-bottom: 2rem;
  padding: 0.85rem 1rem;
  border: 1px solid var(--color-brand-border);
  border-radius: var(--surface-radius-sm);
  background: var(--color-brand-soft);
}

.business-context-icon {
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

.business-context-card-copy {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 0.1rem;
}

.business-context-card-label {
  color: var(--color-text-muted);
  font-size: 0.69rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

.business-context-card-copy strong {
  overflow-wrap: anywhere;
  color: var(--color-text-strong);
  font-size: 0.9rem;
}

.business-context-card-link {
  flex: 0 0 auto;
  color: var(--color-primary);
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
}

.business-context-card-link:hover,
.business-context-card-link:focus-visible {
  color: var(--color-primary-hover);
  text-decoration: underline;
}

.login-heading {
  margin-bottom: 1.75rem;
}

.login-heading h1 {
  margin: 0 0 0.45rem;
  color: var(--color-text-strong);
  font-size: clamp(1.65rem, 3vw, 2rem);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.15;
}

.login-heading p {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.92rem;
  line-height: 1.55;
}

.login-form {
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

.login-submit {
  gap: 0.55rem;
  margin-top: 0.15rem;
  text-transform: none;
}

.login-submit-arrow {
  margin-left: auto;
}

.login-message {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  margin: 1rem 0 0;
  padding: 0.8rem 0.9rem;
  border: 1px solid var(--color-error-border);
  border-radius: var(--field-radius);
  background: var(--color-error-soft);
  color: var(--color-error-hover);
  font-size: 0.82rem;
  line-height: 1.5;
}

.login-message .las {
  flex: 0 0 auto;
  margin-top: 0.1rem;
}

.login-help {
  margin: 1.35rem 0 0;
  color: var(--color-text-muted);
  font-size: 0.76rem;
  line-height: 1.55;
  text-align: center;
}

@media (max-width: 767.98px) {
  .auth-page {
    min-height: 100vh;
    padding: 1rem;
  }

  .auth-shell {
    grid-template-columns: minmax(0, 1fr);
    width: min(100%, 31rem);
    min-height: 0;
    border-radius: 1.2rem;
  }

  .auth-aside {
    min-height: 13rem;
    padding: 1.5rem;
  }

  .auth-brand .auth-brand-name {
    width: 8.5rem;
  }

  .auth-aside-copy {
    margin: 2rem 0 0;
    padding: 0;
  }

  .auth-aside-copy h2 {
    margin-bottom: 0.55rem;
    font-size: 1.7rem;
  }

  .auth-aside-copy p,
  .auth-aside-footer {
    display: none;
  }

  .auth-aside-decoration {
    right: -7rem;
    bottom: -8rem;
    width: 18rem;
    height: 18rem;
  }

  .auth-brand-mark {
    font-size: 5rem;
  }

  .login-card {
    width: 100%;
    padding: 1.5rem;
  }
}
</style>
