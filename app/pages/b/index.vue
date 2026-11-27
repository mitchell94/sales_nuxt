<script setup lang="ts">
definePageMeta({
  layout: 'default',
})

// composables
useSeoMeta({
  title: 'Acceso | Sistema de ventas',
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
const { readLastBusinessSlug, saveLastBusinessSlug } = useBusinessSlugMemory()

// data
const slug = ref('')
const message = ref('')
const rememberedSlug = ref('')

// functions
const continueToBusiness = async () => {
  const normalizedSlug = normalizedSlugPreview.value

  if (!normalizedSlug) {
    message.value = isInvoiceLookupEntry.value
      ? 'Ingresa el RUC o código de tu negocio para continuar.'
      : 'Ingresa el RUC de tu negocio para continuar.'
    return
  }

  rememberedSlug.value = saveLastBusinessSlug(normalizedSlug)
  const businessPath = isInvoiceLookupEntry.value ? 'consulta-comprobante' : 'login'
  await router.push(`/b/${normalizedSlug}/${businessPath}`)
}

const reuseRememberedSlug = () => {
  if (!rememberedSlug.value) {
    return
  }

  slug.value = rememberedSlug.value
  message.value = ''
}
// computed
const isInvoiceLookupEntry = computed(() => route.query.next === 'consulta-comprobante')
const normalizedSlugPreview = computed(() => slug.value.trim().toLowerCase())
const hasRememberedSlug = computed(() => !!rememberedSlug.value)

// watchers
watch(normalizedSlugPreview, (value) => {
  if (!value) {
    rememberedSlug.value = readLastBusinessSlug()
  }
})

// lifecycle
onMounted(() => {
  const lastBusinessSlug = readLastBusinessSlug()
  rememberedSlug.value = lastBusinessSlug

  if (!slug.value && lastBusinessSlug) {
    slug.value = lastBusinessSlug
  }
})

</script>

<template>
  <main class="business-access-page">
    <div class="business-access-shell">
      <section class="business-access-aside" aria-label="Sistema de ventas">
        <div class="business-access-brand">
          <span
            class="business-access-brand-name"
            role="img"
            aria-label="Sistema de ventas"
          >Sistema de ventas</span>
        </div>
        <div class="business-access-aside-copy">
          <span class="business-access-eyebrow">
            <span class="las la-store" aria-hidden="true"></span>
            {{ isInvoiceLookupEntry ? 'Consulta de comprobantes' : 'Bienvenido a Ventas' }}
          </span>
          <h1>
            {{ isInvoiceLookupEntry ? 'Encuentra el comprobante de tu negocio.' : 'Las ventas de tu negocio empiezan aquí.' }}
          </h1>
          <p>
            {{ isInvoiceLookupEntry ? 'Identifica el negocio que emitió tu comprobante.' : 'Selecciona tu espacio de trabajo para ingresar al sistema.' }}
          </p>
        </div>
        <div class="business-access-decoration" aria-hidden="true">
          <span class="business-access-orbit business-access-orbit-one"></span>
          <span class="business-access-orbit business-access-orbit-two"></span>
          <span class="business-access-mark las la-shopping-basket"></span>
        </div>
        <span class="business-access-aside-footer">
          {{ isInvoiceLookupEntry ? 'Portal de comprobantes para clientes' : 'Ventas, caja e inventario' }}
        </span>
      </section>

      <section class="business-access-card" aria-labelledby="business-access-title">
        <div class="business-access-step">
          <span class="business-access-step-number">01</span>
          <span>{{ isInvoiceLookupEntry ? 'Identifica tu negocio' : 'Selecciona tu negocio' }}</span>
        </div>

        <div class="business-access-heading">
          <h2 id="business-access-title">
            {{ isInvoiceLookupEntry ? '¿Qué negocio emitió tu comprobante?' : '¿Dónde trabajas?' }}
          </h2>
          <p>
            {{ isInvoiceLookupEntry ? 'Ingresa su RUC o código para continuar a la consulta.' : 'Escribe el RUC de tu negocio para continuar al inicio de sesión.' }}
          </p>
        </div>

        <div v-if="hasRememberedSlug" class="business-access-memory">
          <div class="business-access-memory-copy">
            <span class="business-access-memory-icon las la-history" aria-hidden="true"></span>
            <span>
              <span class="business-access-memory-label">Usada recientemente</span>
              <strong>{{ rememberedSlug }}</strong>
            </span>
          </div>
          <button
            type="button"
            class="btn btn-sm btn-out-primary-cd business-access-memory-button"
            @click="reuseRememberedSlug"
          >
            Usar esta <span class="las la-arrow-right" aria-hidden="true"></span>
          </button>
        </div>

        <form class="business-access-form" @submit.prevent="continueToBusiness">
          <label for="business-slug" class="business-access-field-label">
            {{ isInvoiceLookupEntry ? 'RUC o código del negocio' : 'RUC del negocio' }}
          </label>
          <div class="business-access-input-wrap">
            <span class="business-access-input-icon las la-link" aria-hidden="true"></span>
            <input
              id="business-slug"
              v-model="slug"
              type="text"
              class="form-control form-control-lg"
              :placeholder="isInvoiceLookupEntry ? '201234567890 o negocio-demo' : '201234567890'"
              autocomplete="off"
              autocapitalize="none"
              spellcheck="false"
              @input="message = ''"
            />
          </div>

          <p class="business-access-hint">
            <span class="las la-info-circle" aria-hidden="true"></span>
            <template v-if="isInvoiceLookupEntry">
              Ingresa el RUC o el código que aparece en el enlace de tu negocio.
            </template>
            <template v-else>
              Ingresa el número de RUC asociado a tu negocio. Ejemplo: <strong>201234567890</strong>.
            </template>
          </p>

          <button type="submit" class="btn btn-primary-cd btn-lg business-access-button w-100">
            {{ isInvoiceLookupEntry ? 'Continuar a la consulta' : 'Continuar' }}
            <span class="las la-arrow-right" aria-hidden="true"></span>
          </button>
        </form>

        <p v-if="message" class="business-access-message" role="alert">
          <span class="las la-exclamation-circle" aria-hidden="true"></span>
          {{ message }}
        </p>
        <p class="business-access-footnote">
          {{
            isInvoiceLookupEntry
              ? 'Si no encuentras el RUC o código, solicítalo al negocio que emitió el comprobante.'
              : 'Si no conoces el RUC registrado, consúltalo con la administración de tu negocio.'
          }}
        </p>
      </section>
    </div>
  </main>
</template>

<style scoped>
.business-access-page {
  --access-brand-ink: var(--color-on-primary);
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

.business-access-shell {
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

.business-access-aside {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  padding: clamp(2rem, 4vw, 3.5rem);
  overflow: hidden;
  color: var(--access-brand-ink);
  background: var(--gradient-primary);
  isolation: isolate;
}

.business-access-brand {
  position: relative;
  z-index: 1;
}

.business-access-brand-name {
  display: inline-block;
  width: min(11rem, 100%);
  color: var(--access-brand-ink);
  font-size: 1.35rem;
  font-weight: 750;
}

.business-access-aside-copy,
.business-access-aside-footer {
  position: relative;
  z-index: 1;
}

.business-access-aside-copy {
  margin-block: auto;
  padding-block: 4rem;
}

.business-access-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  margin-bottom: 1.1rem;
  color: color-mix(in srgb, var(--access-brand-ink) 80%, transparent);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.business-access-aside-copy h1 {
  max-width: 23rem;
  margin: 0 0 1rem;
  color: var(--access-brand-ink);
  font-size: clamp(2rem, 3.7vw, 3.2rem);
  font-weight: 700;
  letter-spacing: -0.045em;
  line-height: 1.08;
}

.business-access-aside-copy p {
  max-width: 23rem;
  margin: 0;
  color: color-mix(in srgb, var(--access-brand-ink) 78%, transparent);
  font-size: 0.98rem;
  line-height: 1.7;
}

.business-access-aside-footer {
  color: color-mix(in srgb, var(--access-brand-ink) 68%, transparent);
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.business-access-decoration {
  position: absolute;
  z-index: -1;
  right: -5rem;
  bottom: 2rem;
  width: 20rem;
  height: 20rem;
  color: color-mix(in srgb, var(--access-brand-ink) 20%, transparent);
}

.business-access-orbit {
  position: absolute;
  inset: 0;
  border: 1px solid currentColor;
  border-radius: 50%;
}

.business-access-orbit-one {
  transform: scale(0.72) rotate(-24deg);
}

.business-access-orbit-two {
  transform: scale(1) rotate(34deg);
}

.business-access-mark {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 7rem;
}

.business-access-card {
  align-self: center;
  width: min(100%, 34rem);
  margin-inline: auto;
  padding: clamp(2rem, 5vw, 4.25rem);
}

.business-access-step {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 1.5rem;
  color: var(--color-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.business-access-step-number {
  display: grid;
  width: 2rem;
  height: 2rem;
  place-items: center;
  border-radius: 0.65rem;
  background: var(--color-brand-soft);
  color: var(--color-primary);
  font-size: 0.7rem;
}

.business-access-heading {
  margin-bottom: 1.75rem;
}

.business-access-heading h2 {
  margin: 0 0 0.5rem;
  color: var(--color-text-strong);
  font-size: clamp(1.65rem, 3vw, 2rem);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.15;
}

.business-access-heading p {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.92rem;
  line-height: 1.55;
}

.business-access-memory {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
  padding: 0.85rem 1rem;
  border: 1px solid var(--color-brand-border);
  border-radius: var(--surface-radius-sm);
  background: var(--color-brand-soft);
}

.business-access-memory-copy {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 0.7rem;
}

.business-access-memory-copy > span:last-child {
  display: grid;
  min-width: 0;
  gap: 0.1rem;
}

.business-access-memory-icon {
  display: grid;
  flex: 0 0 2.3rem;
  width: 2.3rem;
  height: 2.3rem;
  place-items: center;
  border-radius: 0.7rem;
  background: var(--color-surface);
  color: var(--color-primary);
  font-size: 1rem;
}

.business-access-memory-label {
  color: var(--color-text-muted);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.business-access-memory-copy strong {
  overflow-wrap: anywhere;
  color: var(--color-text-strong);
  font-size: 0.82rem;
}

.business-access-memory-button {
  flex: 0 0 auto;
  gap: 0.4rem;
}

.business-access-form {
  display: grid;
  gap: 0.65rem;
}

.business-access-field-label {
  display: block;
  color: var(--color-text-strong);
  font-size: 0.82rem;
  font-weight: 700;
}

.business-access-input-wrap {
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

.business-access-input-wrap:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 0.22rem var(--color-focus-ring), var(--field-shadow-focus);
}

.business-access-input-icon {
  flex: 0 0 auto;
  color: var(--color-text-muted);
  font-size: 1rem;
}

.business-access-input-wrap input,
.business-access-input-wrap input:focus {
  min-width: 0;
  min-height: 0;
  padding: 0;
  border: 0 !important;
  border-radius: 0;
  background: transparent;
  box-shadow: none !important;
  color: var(--color-text);
}

.business-access-hint {
  display: flex;
  align-items: flex-start;
  gap: 0.45rem;
  margin: 0.15rem 0 0.85rem;
  color: var(--color-text-muted);
  font-size: 0.78rem;
  line-height: 1.5;
}

.business-access-hint > .las {
  flex: 0 0 auto;
  margin-top: 0.12rem;
  color: var(--color-primary);
}

.business-access-hint strong {
  color: var(--color-text);
}

.business-access-button {
  justify-content: center;
  gap: 0.55rem;
  margin-top: 0.2rem;
}

.business-access-message {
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

.business-access-message > .las {
  flex: 0 0 auto;
  margin-top: 0.1rem;
}

.business-access-footnote {
  margin: 1.35rem 0 0;
  color: var(--color-text-muted);
  font-size: 0.76rem;
  line-height: 1.55;
  text-align: center;
}

@media (max-width: 767.98px) {
  .business-access-page {
    min-height: 100vh;
    padding: 1rem;
  }

  .business-access-shell {
    grid-template-columns: minmax(0, 1fr);
    width: min(100%, 31rem);
    min-height: 0;
    border-radius: 1.2rem;
  }

  .business-access-aside {
    min-height: 13rem;
    padding: 1.5rem;
  }

  .business-access-brand-name {
    width: 8.5rem;
  }

  .business-access-aside-copy {
    margin: 2rem 0 0;
    padding: 0;
  }

  .business-access-aside-copy h1 {
    margin-bottom: 0.55rem;
    font-size: 1.7rem;
  }

  .business-access-aside-copy p,
  .business-access-aside-footer {
    display: none;
  }

  .business-access-decoration {
    right: -7rem;
    bottom: -8rem;
    width: 18rem;
    height: 18rem;
  }

  .business-access-mark {
    font-size: 5rem;
  }

  .business-access-card {
    width: 100%;
    padding: 1.5rem;
  }

  .business-access-memory {
    align-items: flex-start;
    flex-direction: column;
  }

  .business-access-memory-button {
    align-self: flex-end;
  }
}
</style>
