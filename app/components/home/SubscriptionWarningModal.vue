<script setup lang="ts">
// composables
const { withBusinessSlug } = useBusinessRoutes()

// stores
const authStore = useAuthStore()
const isAdministrator = computed(() =>
  authStore.profiles.some((profile) => profile.profile === 'administrator'),
)

// functions
const closeSubscriptionWarning = () => {
  authStore.setSubscriptionWarningShown(true)
}

const openSubscriptionModule = async () => {
  if (!isAdministrator.value) return
  authStore.setSubscriptionWarningShown(true)
  await navigateTo(withBusinessSlug('/home/subscription'))
}
// computed
const shouldShowSubscriptionWarning = computed(
  () =>
    authStore.subscriptionAccess.shouldShowWarningModal &&
    !authStore.subscriptionWarningShown &&
    authStore.subscriptionAccess.state === 'expiring',
)

</script>

<template>
  <Teleport to="body">
    <div
      v-if="shouldShowSubscriptionWarning"
      class="modal fade show d-block"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscriptionwarningmodal-title"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-body">
            <div class="modal-head">
              <div>
                <div class="warning-kicker">Suscripción</div>
                <h2 class="modal-title mb-0" id="subscriptionwarningmodal-title">
                  {{ authStore.subscriptionAccess.warningTitle || 'Licencia por vencer' }}
                </h2>
              </div>
            </div>
            <p class="mb-3">
              {{
                authStore.subscriptionAccess.warningMessage || 'Tu licencia está próxima a vencer.'
              }}
            </p>
            <p v-if="!isAdministrator" class="mb-3 text-muted">
              Comunica esta fecha a la persona administradora del negocio para que pueda revisar la
              suscripción.
            </p>
            <div class="warning-chip">
              Próximo vencimiento en
              {{ authStore.subscriptionAccess.daysUntilDue ?? '-' }} día<span
                v-if="authStore.subscriptionAccess.daysUntilDue !== 1"
                >s</span
              >
            </div>

            <div class="modal-actions">
              <button
                type="button"
                class="btn btn-out-secondary-cd"
                @click="closeSubscriptionWarning"
              >
                Más tarde
              </button>
              <button
                v-if="isAdministrator"
                type="button"
                class="btn btn-primary-cd"
                @click="openSubscriptionModule"
              >
                Ver suscripción
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.warning-kicker {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-warning-hover);
}

.warning-chip {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 0.45rem 0.8rem;
  background: color-mix(in srgb, var(--color-warning) 14%, var(--color-surface));
  color: var(--color-on-warning);
  font-weight: 600;
}
</style>
