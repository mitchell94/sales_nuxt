<script setup lang="ts">
type ErrorDetails = {
  statusCode?: number
  statusMessage?: string
}

// props & emits
const props = defineProps<{
  error?: ErrorDetails
}>()

// data
const errorCode = computed(() => Number(props.error?.statusCode) || 404)
const isNotFound = computed(() => errorCode.value === 404)

// functions
const redirectFromError = (path: string) => clearError({ redirect: path })

const handleHome = () => redirectFromError('/')
const handleAccess = () => redirectFromError('/b')
// computed
const errorTitle = computed(() =>
  isNotFound.value ? 'Página no encontrada' : 'Algo no salió como esperábamos',
)

const errorDescription = computed(() =>
  isNotFound.value
    ? 'La dirección que buscas no existe o ya no está disponible. Regresa al acceso de tu negocio para continuar.'
    : 'No pudimos completar esta solicitud. Regresa al acceso de tu negocio o intenta nuevamente.',
)

const errorLabel = computed(() => (isNotFound.value ? 'Ruta no disponible' : 'Solicitud no disponible'))

</script>

<template>
  <div class="error-page">
    <div class="error-page-backdrop" aria-hidden="true">
      <span class="error-page-orb error-page-orb-large"></span>
      <span class="error-page-orb error-page-orb-small"></span>
    </div>

    <main class="error-shell" aria-labelledby="error-title">
      <header class="error-header">
        <NuxtLink to="/" class="error-brand" aria-label="Ir al inicio del sistema de ventas" @click.prevent="handleHome">
          <span class="error-brand-mark">
            <span class="las la-store" aria-hidden="true"></span>
          </span>
          <span class="error-brand-copy">
            <span class="error-brand-company">Codex Technology</span>
            <span class="error-brand-product">Sistema de ventas</span>
          </span>
        </NuxtLink>

        <span class="error-context">Plataforma de ventas</span>
      </header>

      <section class="error-card">
        <div class="error-card-visual" aria-hidden="true">
          <div class="error-visual-grid"></div>
          <div class="error-visual-halo error-visual-halo-outer"></div>
          <div class="error-visual-halo error-visual-halo-inner"></div>
          <span class="error-visual-code">{{ errorCode }}</span>
          <span class="error-visual-badge">
            <span class="error-visual-dot"></span>
            {{ errorLabel }}
          </span>
        </div>

        <div class="error-card-content">
          <span class="error-kicker">Código {{ errorCode }}</span>
          <h1 id="error-title">{{ errorTitle }}</h1>
          <p class="error-description">{{ errorDescription }}</p>

          <div class="error-actions">
            <button type="button" class="btn btn-primary-cd" @click="handleHome">
              <svg class="error-action-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
                <path d="M9 21v-6h6v6" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
              </svg>
              Volver al inicio
            </button>
            <button type="button" class="btn btn-out-secondary-cd" @click="handleAccess">
              <svg class="error-action-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                <path d="m11 8 4 4-4 4M3 12h12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              Elegir negocio
            </button>
          </div>

          <div class="error-note">
            <svg class="error-note-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" />
              <path d="M12 10.5v5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
              <circle cx="12" cy="7.5" r="1" fill="currentColor" />
            </svg>
            <p>Si llegaste aquí desde un enlace guardado, verifica la dirección o vuelve a abrir el panel desde el inicio.</p>
          </div>
        </div>
      </section>

      <footer class="error-footer">
        <span>Codex Technology</span>
        <span class="error-footer-separator" aria-hidden="true"></span>
        <span>Sistema para ventas, caja e inventario</span>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.error-page {
  position: relative;
  display: flex;
  min-height: 100vh;
  overflow: hidden;
  background:
    radial-gradient(circle at 12% 8%, color-mix(in srgb, var(--color-ocean) 14%, transparent), transparent 28%),
    linear-gradient(145deg, var(--color-surface) 0%, var(--color-background) 58%, var(--color-accent) 100%);
  color: var(--color-dark);
}

.error-page-backdrop {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.error-page-backdrop::before,
.error-page-backdrop::after {
  position: absolute;
  content: '';
  width: 20rem;
  height: 20rem;
  border: 1px solid color-mix(in srgb, var(--color-primary) 10%, transparent);
  border-radius: 50%;
}

.error-page-backdrop::before {
  top: -10rem;
  right: 12%;
}

.error-page-backdrop::after {
  right: 4%;
  bottom: -13rem;
  width: 28rem;
  height: 28rem;
}

.error-page-orb {
  position: absolute;
  display: block;
  border-radius: 50%;
  background: color-mix(in srgb, var(--color-primary) 10%, transparent);
  filter: blur(1px);
}

.error-page-orb-large {
  top: 16%;
  right: -8rem;
  width: 16rem;
  height: 16rem;
}

.error-page-orb-small {
  bottom: 14%;
  left: -3rem;
  width: 7rem;
  height: 7rem;
  background: color-mix(in srgb, var(--color-ocean) 12%, transparent);
}

.error-shell {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  flex-direction: column;
  box-sizing: border-box;
  width: min(100%, 78rem);
  min-height: 100vh;
  margin: 0 auto;
  padding: 2rem clamp(1.25rem, 5vw, 3rem) 1.5rem;
}

.error-header,
.error-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.error-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.8rem;
  color: inherit;
  text-decoration: none;
}

.error-brand-mark {
  display: inline-flex;
  width: 2.65rem;
  height: 2.65rem;
  align-items: center;
  justify-content: center;
  border-radius: 0.85rem;
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
  box-shadow: 0 0.7rem 1.5rem color-mix(in srgb, var(--color-primary) 22%, transparent);
}

.error-brand-mark img {
  width: 1.55rem;
  height: 1.55rem;
}

.error-brand-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.05;
}

.error-brand-company {
  color: var(--color-text-muted);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.error-brand-product {
  margin-top: 0.25rem;
  color: var(--color-dark);
  font-size: 1rem;
  font-weight: 700;
}

.error-context,
.error-kicker,
.error-visual-badge {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.error-context {
  color: var(--color-text-muted);
}

.error-card {
  display: grid;
  grid-template-columns: minmax(16rem, 0.84fr) minmax(0, 1.16fr);
  margin: auto 0;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-primary) 14%, var(--color-border));
  border-radius: 1.5rem;
  background: var(--color-surface);
  box-shadow: var(--surface-shadow);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.error-card-visual {
  position: relative;
  display: grid;
  min-height: 28rem;
  overflow: hidden;
  place-items: center;
  isolation: isolate;
  background: var(--gradient-primary);
}

.error-visual-grid {
  position: absolute;
  inset: 0;
  z-index: -1;
  opacity: 0.18;
  background-image:
    linear-gradient(color-mix(in srgb, var(--color-on-brand) 35%, transparent) 1px, transparent 1px),
    linear-gradient(90deg, color-mix(in srgb, var(--color-on-brand) 35%, transparent) 1px, transparent 1px);
  background-size: 2.2rem 2.2rem;
  transform: perspective(24rem) rotateX(58deg) scale(1.6) translateY(4rem);
}

.error-visual-halo {
  position: absolute;
  border: 1px solid color-mix(in srgb, var(--color-on-brand) 24%, transparent);
  border-radius: 50%;
}

.error-visual-halo-outer {
  width: 23rem;
  height: 23rem;
}

.error-visual-halo-inner {
  width: 15rem;
  height: 15rem;
  border-color: color-mix(in srgb, var(--color-on-brand) 34%, transparent);
}

.error-visual-code {
  position: relative;
  color: color-mix(in srgb, var(--color-on-brand) 95%, transparent);
  font-size: clamp(6rem, 14vw, 10rem);
  font-weight: 800;
  letter-spacing: -0.1em;
  line-height: 0.8;
  text-shadow: 0 1rem 2rem color-mix(in srgb, var(--color-primary-hover) 24%, transparent);
}

.error-visual-badge {
  position: absolute;
  right: 1.25rem;
  bottom: 1.25rem;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.55rem 0.75rem;
  border: 1px solid color-mix(in srgb, var(--color-on-brand) 22%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, var(--color-primary-hover) 24%, transparent);
  color: color-mix(in srgb, var(--color-on-brand) 90%, transparent);
  font-size: 0.68rem;
  letter-spacing: 0.05em;
}

.error-visual-dot {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background: var(--layout-menu-active-bar);
  box-shadow: 0 0 0 0.25rem color-mix(in srgb, var(--layout-menu-active-bar) 14%, transparent);
}

.error-card-content {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(2rem, 5vw, 4.5rem);
}

.error-kicker {
  color: var(--color-primary);
}

.error-card h1 {
  max-width: 28rem;
  margin: 0.8rem 0 0;
  color: var(--color-dark);
  font-size: clamp(2rem, 4vw, 3.25rem);
  font-weight: 800;
  letter-spacing: -0.045em;
  line-height: 1.05;
}

.error-description {
  max-width: 34rem;
  margin: 1.2rem 0 0;
  color: var(--color-text-muted);
  font-size: 1rem;
  line-height: 1.75;
}

.error-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
  margin-top: 1.75rem;
}

.error-action-icon {
  width: 1.05rem;
  height: 1.05rem;
  margin-right: 0.45rem;
}

.error-note {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  max-width: 34rem;
  margin-top: 2rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
  color: var(--color-text-muted);
}

.error-note-icon {
  flex: 0 0 1.05rem;
  width: 1.05rem;
  height: 1.05rem;
  margin-top: 0.15rem;
  color: var(--color-primary);
}

.error-note p {
  margin: 0;
  font-size: var(--font-size-secondary);
  line-height: 1.55;
}

.error-footer {
  justify-content: flex-start;
  margin-top: 1.5rem;
  color: var(--color-text-muted);
  font-size: var(--font-size-helper);
}

.error-footer-separator {
  width: 0.25rem;
  height: 0.25rem;
  border-radius: 50%;
  background: var(--color-border-strong);
}

@media (max-width: 767.98px) {
  .error-card {
    grid-template-columns: 1fr;
  }

  .error-card-visual {
    min-height: 16rem;
  }

  .error-visual-halo-outer {
    width: 15rem;
    height: 15rem;
  }

  .error-visual-halo-inner {
    width: 10rem;
    height: 10rem;
  }

  .error-card-content {
    padding: 2rem 1.5rem 1.75rem;
  }
}

@media (max-width: 575.98px) {
  .error-shell {
    width: 100%;
    padding: 1rem;
  }

  .error-context {
    display: none;
  }

  .error-brand-product {
    font-size: 0.92rem;
  }

  .error-card {
    border-radius: 1.15rem;
  }

  .error-card-visual {
    min-height: 13rem;
  }

  .error-visual-badge {
    right: 0.85rem;
    bottom: 0.85rem;
  }

  .error-actions {
    display: grid;
    grid-template-columns: 1fr;
  }

  .error-actions .btn {
    width: 100%;
  }

  .error-footer {
    flex-wrap: wrap;
    margin-top: 1rem;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .error-page-orb-large {
    animation: error-float 9s ease-in-out infinite;
  }

  .error-page-orb-small {
    animation: error-float 7s ease-in-out 1s infinite reverse;
  }
}

@keyframes error-float {
  0%,
  100% {
    transform: translate3d(0, 0, 0);
  }

  50% {
    transform: translate3d(0, -0.8rem, 0);
  }
}
</style>
