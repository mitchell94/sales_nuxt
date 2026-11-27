<script setup lang="ts">
// imports
import SubscriptionInvoices from '~/components/home/subscription/SubscriptionInvoices.vue'
import SubscriptionOverview from '~/components/home/subscription/SubscriptionOverview.vue'
import SubscriptionPaymentAction from '~/components/home/subscription/SubscriptionPaymentAction.vue'
import SubscriptionPaymentAttempts from '~/components/home/subscription/SubscriptionPaymentAttempts.vue'

definePageMeta({
  layout: 'home',
  middleware: 'auth',
})

// composables
useSeoMeta({
    title: 'Ventas | Suscripción',
  robots: 'noindex, nofollow',
})

const {
  documentGuard,
  downloadInvoiceAdjustmentDocument,
  downloadInvoiceDocument,
  downloadInvoicePdf,
  isAdministrator,
  isLoading,
  isProcessingPayment,
  isRetrying,
  isSubscriptionExpired,
  loadSubscription,
  openCheckout,
  paymentAction,
  pdfGuard,
  userCapacity,
  restrictedAccessMessage,
  retryAttempt,
  showPaymentAction,
  subscription,
  tenant,
  entitlements,
} = useSubscription()

// lifecycle
onMounted(() => {
  loadSubscription()
})
</script>

<template>
  <section class="index-section">
    <div class="container-fluid">
      <h1 class="page-title">Suscripción</h1>
      <div class="section-container">
        <SubscriptionPaymentAction
          v-if="showPaymentAction && subscription && paymentAction"
          :is-retrying="isRetrying"
          :is-processing-payment="isProcessingPayment"
          :payment-action="paymentAction"
          :payment-attempts="subscription.paymentAttempts"
          @open-checkout="openCheckout"
          @retry-attempt="retryAttempt"
        />

        <div v-if="!isAdministrator" class="alert alert-warning">
          <template v-if="isSubscriptionExpired">
            <h2 class="h5 mb-2">Acceso restringido por suscripción vencida</h2>
            <p class="mb-2">
              {{ restrictedAccessMessage }}
            </p>
            <p class="mb-0 text-muted">
              Solo la persona administradora del negocio puede gestionar el pago y reactivar el acceso completo.
            </p>
          </template>
          <template v-else>
            Solo la persona administradora del negocio puede gestionar la suscripción.
          </template>
        </div>

        <div v-else-if="isLoading" class="card">
          <div class="card-body text-muted">Cargando estado de suscripción...</div>
        </div>

        <div v-else-if="!subscription" class="card">
          <div class="card-body text-muted">No hay suscripción asociada a este negocio.</div>
        </div>

        <div v-else class="subscription-stack">
          <SubscriptionOverview
            :subscription="subscription"
            :tenant="tenant"
            :entitlements="entitlements"
            :user-capacity="userCapacity"
          />

          <SubscriptionPaymentAttempts
            :attempts="subscription.paymentAttempts"
          />

          <SubscriptionInvoices
            :document-disabled="documentGuard.disabled"
            :invoices="subscription.invoices"
            :pdf-disabled="pdfGuard.disabled"
            @download-adjustment-document="downloadInvoiceAdjustmentDocument"
            @download-document="downloadInvoiceDocument"
            @download-pdf="downloadInvoicePdf"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.subscription-stack {
  display: grid;
  gap: 0.75rem;
}

@media (min-width: 768px) {
  .subscription-stack {
    gap: 1.5rem;
  }
}
</style>
