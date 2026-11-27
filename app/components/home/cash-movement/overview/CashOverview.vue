<script setup lang="ts">
// imports
import { getCashPaymentMethodLabel, getSortedCashMethodTotals } from '~/utils/cashPaymentMethods'
import type { CashSessionSummary } from '~/types/cash'
import { formatInstant } from '~/utils/temporal'

// composables
const { getStatusBadgeClass } = useUiLabels()

// stores
const cashStore = useCashStore()

// functions
const formatMoney = (amount: number | null | undefined) => `S/ ${Number(amount ?? 0).toFixed(2)}`
// computed
const currentStatus = computed(() => (cashStore.currentSession ? 'Caja abierta' : 'Caja cerrada'))
const currentStatusClass = computed(() => getStatusBadgeClass(cashStore.currentSession ? 'open' : 'closed'))
const lastClosedSession = computed<CashSessionSummary | null>(() =>
  cashStore?.history?.find((item) => item.status === 'closed') ?? null,
)
const currentIncomeByMethod = computed(() =>
  getSortedCashMethodTotals(cashStore.currentSession?.totals.incomeByMethod),
)
const currentExpenseByMethod = computed(() =>
  getSortedCashMethodTotals(cashStore.currentSession?.totals.expenseByMethod),
)
const lastClosedIncomeByMethod = computed(() =>
  getSortedCashMethodTotals(lastClosedSession.value?.totals.incomeByMethod),
)
const lastClosedExpenseByMethod = computed(() =>
  getSortedCashMethodTotals(lastClosedSession.value?.totals.expenseByMethod),
)
</script>

<template>
  <div class="cash-overview section-container">
    <div class="card overview-hero">
      <div class="card-body">
        <div class="overview-hero-content">
          <div>
            <div class="overview-eyebrow">Caja</div>
            <h2 class="overview-title">Panel operativo del turno</h2>
            <p class="overview-copy mb-0">
              Controla el saldo actual, registra movimientos y gestiona la apertura o cierre sin salir del mismo
              módulo.
            </p>
          </div>
          <div class="overview-hero-side">
            <span :class="currentStatusClass">{{ currentStatus }}</span>
            <div v-if="cashStore.currentSession" class="overview-meta">
              Abierta el {{ formatInstant(cashStore.currentSession.openedAt) }}
            </div>
            <div v-else class="overview-meta">Abre una caja para habilitar ingresos y egresos manuales.</div>
          </div>
        </div>
      </div>
    </div>

    <div class="overview-metrics">
      <article class="metric-card card metric-info">
        <div class="card-body">
          <div class="metric-label">Saldo esperado</div>
          <div class="metric-value">{{ formatMoney(cashStore.currentSession?.expectedAmount) }}</div>
          <div class="metric-note">Disponible para el arqueo del turno actual.</div>
        </div>
      </article>

      <article class="metric-card card metric-income">
        <div class="card-body">
          <div class="metric-label">Ingresos del turno</div>
          <div class="metric-value income">{{ formatMoney(cashStore.currentSession?.totals.income) }}</div>
          <div class="metric-note">Incluye cobros automáticos y registros manuales.</div>
          <div v-if="currentIncomeByMethod.length > 0" class="method-breakdown">
            <div v-for="item in currentIncomeByMethod" :key="`${item.method}-${item.amount}`" class="method-breakdown-row">
              <span>{{ getCashPaymentMethodLabel(item.method) }}</span>
              <strong>{{ formatMoney(item.amount) }}</strong>
            </div>
          </div>
        </div>
      </article>

      <article class="metric-card card metric-expense">
        <div class="card-body">
          <div class="metric-label">Egresos del turno</div>
          <div class="metric-value expense">{{ formatMoney(cashStore.currentSession?.totals.expense) }}</div>
          <div class="metric-note">Salidas operativas y ajustes cargados en caja.</div>
          <div v-if="currentExpenseByMethod.length > 0" class="method-breakdown">
            <div v-for="item in currentExpenseByMethod" :key="`${item.method}-${item.amount}`" class="method-breakdown-row">
              <span>{{ getCashPaymentMethodLabel(item.method) }}</span>
              <strong>{{ formatMoney(item.amount) }}</strong>
            </div>
          </div>
        </div>
      </article>

      <article class="metric-card card metric-primary">
        <div class="card-body">
          <div class="metric-label">Monto de apertura</div>
          <div class="metric-value">{{ formatMoney(cashStore.currentSession?.openingAmount) }}</div>
          <div class="metric-note">Base inicial con la que se abrió el turno.</div>
        </div>
      </article>
    </div>

    <div class="overview-secondary">
      <article class="card">
        <div class="card-body">
          <div class="card-head">
            <div>
              <h2 class="card-title">Turno actual</h2>
            </div>
          </div>

          <dl class="overview-detail-list mb-0">
            <div>
              <dt>Estado</dt>
              <dd>{{ currentStatus }}</dd>
            </div>
            <div>
              <dt>Apertura</dt>
              <dd>{{ formatInstant(cashStore.currentSession?.openedAt) }}</dd>
            </div>
            <div>
              <dt>Arqueo esperado</dt>
              <dd>{{ formatMoney(cashStore.currentSession?.expectedAmount) }}</dd>
            </div>
            <div>
              <dt>Notas</dt>
              <dd>{{ cashStore.currentSession?.notes || 'Sin observaciones registradas.' }}</dd>
            </div>
          </dl>
        </div>
      </article>

      <article class="card">
        <div class="card-body">
          <div class="card-head">
            <div>
              <h2 class="card-title">Último cierre</h2>
            </div>
          </div>

          <dl class="overview-detail-list mb-0">
            <div>
              <dt>Fecha</dt>
              <dd>
                {{ formatInstant(lastClosedSession?.closedAt) }}
              </dd>
            </div>
            <div>
              <dt>Saldo real</dt>
              <dd>{{ formatMoney(lastClosedSession?.closingAmountReal) }}</dd>
            </div>
            <div>
              <dt>Diferencia</dt>
              <dd>{{ formatMoney(lastClosedSession?.differenceAmount) }}</dd>
            </div>
            <div>
              <dt>Detalle</dt>
              <dd>
                <template v-if="lastClosedSession">
                  <span>
                    {{ `Ingresos ${formatMoney(lastClosedSession.totals.income)} | Egresos ${formatMoney(lastClosedSession.totals.expense)}` }}
                  </span>
                  <div v-if="lastClosedIncomeByMethod.length > 0" class="method-breakdown method-breakdown-compact">
                    <div
                      v-for="item in lastClosedIncomeByMethod"
                      :key="`${item.method}-${item.amount}`"
                      class="method-breakdown-row"
                    >
                      <span>{{ getCashPaymentMethodLabel(item.method) }}</span>
                      <strong>{{ formatMoney(item.amount) }}</strong>
                    </div>
                  </div>
                  <div v-if="lastClosedExpenseByMethod.length > 0" class="method-breakdown method-breakdown-compact">
                    <div
                      v-for="item in lastClosedExpenseByMethod"
                      :key="`${item.method}-${item.amount}`"
                      class="method-breakdown-row"
                    >
                      <span>{{ `Egreso ${getCashPaymentMethodLabel(item.method)}` }}</span>
                      <strong>{{ formatMoney(item.amount) }}</strong>
                    </div>
                  </div>
                </template>
                <template v-else>
                  Todavía no hay cierres registrados.
                </template>
              </dd>
            </div>
          </dl>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.overview-hero {
  background: linear-gradient(
    115deg,
    #155e75,
    #0f766e
  );
  color: var(--color-on-secondary);
}

.overview-hero .overview-eyebrow,
.overview-hero .overview-title {
  color: var(--color-on-secondary);
}

.overview-hero .overview-copy,
.overview-hero .overview-meta {
  color: color-mix(in srgb, var(--color-on-secondary) 88%, transparent);
}

.overview-hero-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.overview-eyebrow {
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.overview-title {
  margin: 0.35rem 0 0.5rem;
  font-size: 1.5rem;
}

.overview-hero-side {
  display: grid;
  justify-items: start;
  gap: 0.5rem;
}

.overview-metrics,
.overview-secondary {
  display: grid;
  gap: 0.75rem;
}

.method-breakdown {
  display: grid;
  gap: 0.45rem;
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--color-border);
}

.method-breakdown-compact {
  margin-top: 0.65rem;
}

.method-breakdown-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--layout-gap-control);
  font-size: 0.88rem;
}

.method-breakdown-row span {
  color: var(--color-text-muted);
}

.method-breakdown-row strong {
  font-size: 0.9rem;
}


.metric-label {
  margin-bottom: 0.35rem;
}

.metric-note {
  margin-top: 0.5rem;
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.overview-detail-list {
  display: grid;
  gap: 0.85rem;
}

.overview-detail-list dt {
  margin-bottom: 0.15rem;
  color: var(--color-text-muted);
  font-size: 0.82rem;
  text-transform: uppercase;
}

.overview-detail-list dd {
  margin-bottom: 0;
}

@media (min-width: 768px) {
  .overview-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--layout-gap-main-lg);
  }

  .overview-secondary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--layout-gap-main-lg);
  }
}

@media (min-width: 992px) {
  .overview-hero-content {
    align-items: start;
    grid-template-columns: minmax(0, 1.75fr) minmax(280px, 0.9fr);
    display: grid;
  }

  .overview-metrics {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
