<script setup>
// composables
useHead({
  htmlAttrs: {
    lang: 'es',
  },
})

const route = useRoute()
// stores
const authStore = useAuthStore()
const { stripBusinessPrefix } = useBusinessRoutes()

// computed
const showBootstrapOverlay = computed(
  () => authStore.isBootstrapping && stripBusinessPrefix(route.path) !== '/login',
)
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <Transition name="auth-bootstrap">
    <div v-if="showBootstrapOverlay" class="auth-bootstrap-overlay">
      <div class="auth-bootstrap-card">
        <div class="auth-bootstrap-spinner"></div>
        <div class="auth-bootstrap-title">Recuperando sesión</div>
        <p class="auth-bootstrap-copy">Estamos validando tu acceso para continuar.</p>
      </div>
    </div>
  </Transition>
</template>

<style>
html {
  height: 100vh;
  min-height: 100vh;
}

body {
  position: relative;
  height: 100vh;
  min-height: 100vh;
  margin: 0;
  padding: 0;
}

#__nuxt {
  min-height: 100vh;
}

.auth-bootstrap-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  padding: 1.5rem;
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--color-info) 16%, transparent) 0%, transparent 32%),
    linear-gradient(135deg, color-mix(in srgb, var(--color-background) 96%, var(--color-surface)) 0%, var(--color-background) 100%);
  backdrop-filter: blur(6px);
}

.auth-bootstrap-card {
  width: min(100%, 24rem);
  padding: 1.5rem;
  border: 1px solid color-mix(in srgb, var(--color-info) 18%, var(--color-border));
  border-radius: 1.25rem;
  background: color-mix(in srgb, var(--color-surface) 90%, transparent);
  box-shadow: var(--surface-shadow);
  text-align: center;
}

.auth-bootstrap-spinner {
  width: 2.5rem;
  height: 2.5rem;
  margin: 0 auto 0.9rem;
  border: 4px solid color-mix(in srgb, var(--color-info) 18%, transparent);
  border-top-color: var(--color-info);
  border-radius: 999px;
  animation: auth-bootstrap-spin 0.9s linear infinite;
}

.auth-bootstrap-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-dark);
}

.auth-bootstrap-copy {
  margin: 0.45rem 0 0;
  color: var(--color-text-muted);
}

.auth-bootstrap-enter-active,
.auth-bootstrap-leave-active {
  transition: opacity 0.18s ease;
}

.auth-bootstrap-enter-from,
.auth-bootstrap-leave-to {
  opacity: 0;
}

@keyframes auth-bootstrap-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
