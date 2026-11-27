<script setup lang="ts">
// imports
import type {
  UserCapacity,
  SubscriptionEntitlement,
  SubscriptionResponse,
} from '~/types/subscription'

type Subscription = NonNullable<SubscriptionResponse['subscription']>
type Tenant = SubscriptionResponse['tenant']

// props & emits
const props = defineProps<{
  subscription: Subscription
  tenant: Tenant | null
  entitlements: SubscriptionEntitlement[]
  userCapacity: UserCapacity | null
}>()

const subscription = computed(() => props.subscription)
const tenant = computed(() => props.tenant)
const entitlements = computed(() => props.entitlements)
const userCapacity = computed(() => props.userCapacity)

// composables
const {
  getStatusBadgeClass,
  translateBillingInterval,
  translateProvider,
  translateStatus,
} = useUiLabels()
const { formatCurrency } = useCurrencyFormatter()

// computed
const planFeatures = computed(() =>
  entitlements.value.filter(
    (item) =>
      item.planEnabled === true ||
      (item.planEnabled === undefined && item.source === 'plan' && item.enabled),
  ),
)
</script>

<template>
  <div class="subscription-overview-grid">
    <div class="card h-100">
      <div class="card-body">
        <div class="card-head">
          <div><h2 class="card-title">Plan actual</h2></div>
        </div>
        <div class="d-flex flex-wrap justify-content-between gap-3 align-items-start">
          <div>
            <h2 class="section-heading mb-1">
              {{ subscription.plan.name }}
            </h2>
            <div class="text-muted">
              {{ subscription.plan.code }} ·
              {{ translateBillingInterval(subscription.plan.billingInterval) }}
            </div>
          </div>
          <div class="text-lg-end">
            <span :class="getStatusBadgeClass(subscription.status)">
              {{ translateStatus(subscription.status) }}
            </span>
            <div class="subscription-price mt-2">
              {{
                subscription.plan.collectionMode === 'free'
                  ? 'Costo cero permanente'
                  : formatCurrency(subscription.plan.price, subscription.plan.currency)
              }}
            </div>
          </div>
        </div>

        <div class="subscription-summary-grid mt-3">
          <div class="subscription-summary-item">
            <span>Periodo actual</span>
            <strong>{{ subscription.currentPeriodStart }} al {{ subscription.currentPeriodEnd }}</strong>
          </div>
          <div class="subscription-summary-item">
            <span>{{ subscription.plan.collectionMode === 'free' ? 'Próxima renovación' : 'Próximo cobro' }}</span>
            <strong>{{ subscription.nextBillingDate }}</strong>
          </div>
          <div class="subscription-summary-item">
            <span>Proveedor</span>
            <strong>
              {{
                subscription.plan.collectionMode === 'free'
                  ? 'No aplica (costo cero)'
                  : translateProvider(subscription.paymentProvider)
              }}
            </strong>
          </div>
        </div>

        <section class="mt-4" aria-labelledby="subscription-capacity-title">
          <div class="card-head">
            <h3 id="subscription-capacity-title" class="card-title">Capacidad del plan</h3>
          </div>
          <div v-if="userCapacity" class="subscription-capacity-grid">
            <div class="subscription-summary-item">
              <span>Usuarios activos</span>
              <strong>
                {{ userCapacity.active }} de
                {{ userCapacity.limit === null ? 'Sin límite' : userCapacity.limit }}
              </strong>
              <small v-if="userCapacity.available !== null">{{ userCapacity.available }} cupos disponibles</small>
            </div>
          </div>
          <p v-else class="small text-muted mb-0">
            No se pudo consultar la capacidad de usuarios de este plan.
          </p>
        </section>

        <section class="mt-4" aria-labelledby="subscription-features-title">
          <div class="card-head">
            <h3 id="subscription-features-title" class="card-title">
              Características incluidas
            </h3>
          </div>
          <ul v-if="planFeatures.length" class="subscription-feature-list">
            <li v-for="feature in planFeatures" :key="feature.code">
              <i class="las la-check-circle text-success-cd" aria-hidden="true"></i>
              <div>
                <strong>{{ feature.name || feature.code.replace(/_/g, ' ') }}</strong>
                <p v-if="feature.description" class="small text-muted mb-0">
                  {{ feature.description }}
                </p>
                <span
                  v-if="!feature.enabled"
                  class="small text-warning"
                >
                  Incluida en el plan, pero desactivada para este negocio.
                </span>
              </div>
            </li>
          </ul>
          <p v-else class="small text-muted mb-0">
            No hay características adicionales configuradas para mostrar.
          </p>
        </section>

        <div class="small text-muted mt-3">
          Último intento: {{ subscription.lastPaymentAttemptAt || 'Sin intentos recientes' }}
        </div>
      </div>
    </div>

    <div v-if="tenant" class="card h-100">
      <div class="card-body">
        <div class="card-head">
          <div><h2 class="card-title">Cuenta</h2></div>
        </div>
        <h2 class="section-heading mb-1">{{ tenant.name }}</h2>
        <div class="small text-muted">{{ tenant.slug }}</div>
        <div class="subscription-detail-list mt-3">
          <div>
            <span>Estado del negocio</span>
            <strong>
              <span :class="getStatusBadgeClass(tenant.status)">
                {{ translateStatus(tenant.status) }}
              </span>
            </strong>
          </div>
          <div>
            <span>Correo</span>
            <strong>{{ tenant.email }}</strong>
          </div>
          <div>
            <span>Teléfono</span>
            <strong>{{ tenant.phone || 'Sin teléfono' }}</strong>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.subscription-overview-grid {
  display: grid;
  gap: 0.75rem;
}

.section-heading {
  font-size: 1.15rem;
  font-weight: 700;
}

.subscription-price {
  color: var(--color-dark);
  font-size: 1.45rem;
  font-weight: 700;
}

.subscription-capacity-grid {
  display: grid;
  gap: var(--layout-gap-block);
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
}

.subscription-capacity-grid small {
  color: var(--color-text-muted);
}

.subscription-feature-list {
  display: grid;
  gap: var(--layout-gap-block);
  margin: 0;
  padding: 0;
  list-style: none;
}

.subscription-feature-list li {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
}

.subscription-feature-list li > i {
  margin-top: 0.15rem;
}

.subscription-summary-grid {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
}

.subscription-summary-item,
.subscription-detail-list > div {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background-color: var(--color-surface-muted);
}

.subscription-summary-item span,
.subscription-detail-list span {
  color: var(--color-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
}

.subscription-summary-item strong,
.subscription-detail-list strong {
  color: var(--color-dark);
  font-size: 0.92rem;
  font-weight: 600;
}

.subscription-detail-list {
  display: grid;
  gap: 0.75rem;
}

@media (min-width: 768px) {
  .subscription-overview-grid {
    gap: 1.5rem;
  }
}

@media (min-width: 992px) {
  .subscription-overview-grid {
    grid-template-columns: minmax(0, 2fr) minmax(18rem, 1fr);
  }
}
</style>
