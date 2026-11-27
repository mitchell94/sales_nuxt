<script setup lang="ts">
// imports
import type { SubscriptionPaymentAttemptItem } from '~/types/subscription'

// props & emits
defineProps<{
  attempts: SubscriptionPaymentAttemptItem[]
}>()

// composables
const {
  getStatusBadgeClass,
  translateFlowType,
  translatePaymentMethodType,
  translateProvider,
  translateStatus,
} = useUiLabels()
const { formatCurrency } = useCurrencyFormatter()
const { resolvePrimaryReference } = useSubscriptionPaymentReference()
</script>

<template>
  <div class="card subscription-table-card">
    <div class="card-body">
      <div class="card-head">
        <div><h2 class="card-title">Intentos de pago</h2></div>
      </div>
      <div class="table-responsive">
        <table class="table table-sm table-bordered cd-data-table subscription-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Estado</th>
              <th>Monto</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="attempt in attempts" :key="attempt.id">
              <td>
                <div class="fw-semibold">{{ resolvePrimaryReference(attempt) || `#${attempt.id}` }}</div>
                <small class="text-muted">
                  {{ translateProvider(attempt.provider) }}
                  <template v-if="attempt.paymentMethodType">
                    · {{ translatePaymentMethodType(attempt.paymentMethodType) }}
                  </template>
                  <template v-if="attempt.flowType"> · {{ translateFlowType(attempt.flowType) }}</template>
                </small>
              </td>
              <td>
                <span :class="getStatusBadgeClass(attempt.status)">
                  {{ translateStatus(attempt.status) }}
                </span>
              </td>
              <td>{{ formatCurrency(attempt.amount, attempt.currency) }}</td>
              <td>{{ attempt.requestedAt }}</td>
            </tr>
            <tr v-if="attempts.length === 0">
              <td colspan="4" class="text-center text-muted py-3">Sin intentos de pago</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.subscription-table-card {
  overflow: hidden;
}

.subscription-table th,
.subscription-table td {
  vertical-align: middle;
}

.subscription-table tbody tr:hover {
  background: var(--color-surface);
}
</style>
