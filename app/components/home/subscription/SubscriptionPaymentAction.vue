<script setup lang="ts">
// imports
import type {
  SubscriptionPaymentAttemptItem,
  SubscriptionResponse,
} from '~/types/subscription'

type PaymentAction = NonNullable<NonNullable<SubscriptionResponse['subscription']>['paymentAction']>

// props & emits
defineEmits<{
  openCheckout: []
  retryAttempt: []
}>()

const props = defineProps<{
  isRetrying: boolean
  isProcessingPayment: boolean
  paymentAction: PaymentAction
  paymentAttempts: SubscriptionPaymentAttemptItem[]
}>()

// composables
const {
  translateFlowType,
  translatePaymentMethodType,
  translateProvider,
} = useUiLabels()
const { resolvePrimaryReference } = useSubscriptionPaymentReference()

// computed
const paymentActionTitle = computed(() =>
  props.paymentAction.hasOpenAttempt ? 'Tienes un pago pendiente' : 'Tu último intento venció o falló',
)
const paymentActionCopy = computed(() =>
  props.paymentAction.hasOpenAttempt
    ? 'Puedes continuar el pago con el checkout de Culqi disponible.'
    : 'Genera un nuevo intento para obtener un nuevo checkout de pago.',
)
const paymentActionDescriptors = computed(() =>
  [
    props.paymentAction.provider ? translateProvider(props.paymentAction.provider) : null,
    props.paymentAction.paymentMethodType ? translatePaymentMethodType(props.paymentAction.paymentMethodType) : null,
    props.paymentAction.flowType ? translateFlowType(props.paymentAction.flowType) : null,
  ].filter((descriptor): descriptor is string => !!descriptor),
)
</script>

<template>
  <div class="card">
    <div class="card-body">
      <div class="card-head">
        <div>
          <h2 class="card-title">{{ paymentActionTitle }}</h2>
          <p class="card-subtitle">{{ paymentActionCopy }}</p>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <button
            v-if="
              paymentAction.hasOpenAttempt &&
              (paymentAction.checkoutUrl ||
                paymentAction.culqiOrder?.id ||
                paymentAction.culqiOrder?.urlPe ||
                paymentAction.culqiOrder?.cuotealo)
            "
            class="btn btn-primary-cd"
            type="button"
            :disabled="isProcessingPayment"
            @click="$emit('openCheckout')"
          >
            <span class="las la-credit-card la-fw me-1" aria-hidden="true"></span>
            {{ isProcessingPayment ? 'Procesando...' : 'Ir a pagar' }}
          </button>
          <button
            v-if="paymentAction.canRetry"
            class="btn btn-out-primary-cd"
            type="button"
            :disabled="isRetrying"
            @click="$emit('retryAttempt')"
          >
            <i class="las la-sync" aria-hidden="true"></i>
            {{ isRetrying ? 'Generando...' : 'Reintentar pago' }}
          </button>
        </div>
      </div>

      <div>
        <div v-if="paymentActionDescriptors.length" class="subscription-inline-list mt-2">
          <span v-for="descriptor in paymentActionDescriptors" :key="descriptor">
            {{ descriptor }}
          </span>
        </div>
        <div class="subscription-inline-list mt-2">
          <span v-if="paymentAction.expiresAt">Vence: {{ paymentAction.expiresAt }}</span>
          <span v-if="paymentAction.culqiOrder?.paymentCode">
            Código Culqi: {{ paymentAction.culqiOrder.paymentCode }}
          </span>
          <span v-if="paymentAction.culqiOrder?.id">Orden Culqi: {{ paymentAction.culqiOrder.id }}</span>
          <span v-if="resolvePrimaryReference(paymentAttempts[0])">
            Referencia: {{ resolvePrimaryReference(paymentAttempts[0]) }}
          </span>
        </div>
        <div v-if="paymentAction.culqiOrder?.qr" class="subscription-inline-list mt-2">
          <a :href="paymentAction.culqiOrder.qr" target="_blank" rel="noopener noreferrer">
            Ver QR Culqi
          </a>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.subscription-inline-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  font-size: 0.88rem;
  font-weight: 500;
}
</style>
