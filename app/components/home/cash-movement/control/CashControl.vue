<script setup lang="ts">
// imports
import { getCashPaymentMethodLabel, getSortedCashMethodTotals } from '~/utils/cashPaymentMethods'

// composables
const {
  refreshCashState,
  getCurrentSession,
  openSession,
  closeSession,
} = useCashMovement()
const { success, error, warning } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const { can } = useAuthorization()
const { getStatusBadgeClass } = useUiLabels()
const { listBranches } = useBranches()

const openGuard = useSubmitGuard({ idempotent: true })
const closeGuard = useSubmitGuard({ idempotent: true })

// stores
const authStore = useAuthStore()
const cashStore = useCashStore()

// data
const openingAmount = ref<string>('0')
const openingNotes = ref<string>('')
const closingAmountReal = ref<string>('')
const closingNotes = ref<string>('')
const adminUsername = ref<string>('')
const adminPassword = ref<string>('')
const openingBusy = ref(false)
const closingBusy = ref(false)
const branches = ref<import('~/types/branch').Branch[]>([])
const selectedBranchId = ref('')

// functions
const shouldKeepIdempotencyKey = (caughtError: any) => {
  const status = caughtError?.response?.status
  const code = caughtError?.data?.code || caughtError?.response?._data?.code
  return !status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS'
}

const submitOpenCashSession = async () => {
  await openGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
    const normalizedOpeningAmount = String(openingAmount.value ?? '').trim()
    const numericOpeningAmount = Number(normalizedOpeningAmount)
    if (!normalizedOpeningAmount || !Number.isFinite(numericOpeningAmount) || numericOpeningAmount < 0) {
      warning('Ingresa un monto de apertura válido')
      return
    }

    try {
      openingBusy.value = true
      const response = await openSession({
        branchId: selectedBranchId.value,
        openingAmount: normalizedOpeningAmount,
        notes: openingNotes.value,
      }, {
        idempotencyKey,
      })

      if (response.success) {
        success('Caja abierta')
        openingAmount.value = '0'
        openingNotes.value = ''
        await refreshCashState(selectedBranchId.value)
      }
    } catch (caughtError) {
      if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
      error(getRequestErrorMessage(caughtError, 'No se pudo abrir la caja'))
    } finally {
      openingBusy.value = false
    }
  })
}

onMounted(async () => {
  try {
    branches.value = await listBranches()
    const current = await getCurrentSession()
    selectedBranchId.value = current.cashSession?.branchId || branches.value[0]?.id || ''
    if (selectedBranchId.value) await refreshCashState(selectedBranchId.value)
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudieron cargar las sucursales'))
  }
})

watch(selectedBranchId, (branchId) => {
  if (branchId) void refreshCashState(branchId)
})

const submitCloseCashSession = async () => {
  await closeGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
    const username = adminUsername.value.trim()
    const password = adminPassword.value.trim()
    const normalizedClosingAmount = String(closingAmountReal.value ?? '').trim()
    const numericClosingAmount = Number(normalizedClosingAmount)

    if (!normalizedClosingAmount || !Number.isFinite(numericClosingAmount) || numericClosingAmount < 0) {
      warning('Ingresa un arqueo real válido')
      return
    }

    if (currentUserIsAdministrator.value && !password) {
      warning('Ingresa la contraseña del administrador para cerrar la caja')
      return
    }

    if (!currentUserIsAdministrator.value && (!username || !password)) {
      warning('Ingresa el usuario y la contraseña de un administrador para cerrar la caja')
      return
    }

    try {
      closingBusy.value = true
      const response = await closeSession({
        closingAmountReal: normalizedClosingAmount,
        notes: closingNotes.value,
        adminUsername: currentUserIsAdministrator.value ? null : username,
        adminPassword: password,
      }, {
        idempotencyKey,
      })

      if (response.success) {
        success('Caja cerrada')
        adminUsername.value = ''
        adminPassword.value = ''
        await refreshCashState(selectedBranchId.value)
      }
    } catch (caughtError) {
      if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
      error(getRequestErrorMessage(caughtError, 'No se pudo cerrar la caja'))
    } finally {
      closingBusy.value = false
    }
  })
}

const formatMoney = (amount: number | string | null | undefined) =>
  `S/ ${Number(amount ?? 0).toFixed(2)}`

// computed
const currentSession = computed(() => cashStore.currentSession)
const hasSession = computed(() => !!currentSession.value)
const currentUserIsAdministrator = computed(() =>
  authStore.profiles.some((profile) => profile.profile === 'administrator'),
)

const openingAmountFormatted = computed(() => formatMoney(currentSession.value?.openingAmount))

const totalIncomeFormatted = computed(() => formatMoney(currentSession.value?.totals.income))

const totalExpenseFormatted = computed(() => formatMoney(currentSession.value?.totals.expense))
const incomeByMethod = computed(() => getSortedCashMethodTotals(currentSession.value?.totals.incomeByMethod))
const expenseByMethod = computed(() => getSortedCashMethodTotals(currentSession.value?.totals.expenseByMethod))

const expectedAmountFormatted = computed(() => formatMoney(currentSession.value?.expectedAmount))

const sessionDifference = computed(() => {
  const real = Number(closingAmountReal.value || 0)
  const expected = currentSession.value?.expectedAmount ?? 0

  return real - expected
})

const differenceTone = computed(() => {
  if (sessionDifference.value > 0) return 'positive'
  if (sessionDifference.value < 0) return 'negative'
  return 'neutral'
})

// watchers
watch(
  currentSession,
  (session) => {
    closingAmountReal.value = session?.expectedAmount.toFixed(2) ?? '0'
    closingNotes.value = session?.notes ?? ''
    adminUsername.value = ''
    adminPassword.value = ''
  },
  { immediate: true },
)

</script>

<template>
  <section class="section-container session-layout" aria-label="Control de caja">
    <div class="card card-form"><div class="card-body"><label class="form-label form-label-required" for="cash-branch-id">Sucursal</label><select id="cash-branch-id" v-model="selectedBranchId" class="form-select" required><option value="" disabled>Selecciona una sucursal</option><option v-for="branch in branches" :key="branch.id" :value="branch.id">{{ branch.name }} · {{ branch.cashMode === 'shared' ? 'caja compartida' : 'caja por vendedor' }}</option></select></div></div>
    <template v-if="hasSession">
      <article class="card session-summary-block" aria-labelledby="session-summary-title">
        <div class="card-body session-panel-body">
          <div class="card-head">
            <div>
              <h2 id="session-summary-title" class="card-title">Resumen del turno actual</h2>
              <p class="card-subtitle">
                Revisa el saldo esperado antes de confirmar el cierre y registra cualquier observación
                del arqueo.
              </p>
            </div>
            <span :class="getStatusBadgeClass('open')">Caja abierta</span>
          </div>

          <div class="session-grid">
            <article class="session-metric">
              <div class="session-label">Apertura</div>
              <strong>{{ openingAmountFormatted }}</strong>
            </article>
            <article class="session-metric">
              <div class="session-label">Ingresos</div>
              <strong>{{ totalIncomeFormatted }}</strong>
            </article>
            <article class="session-metric">
              <div class="session-label">Egresos</div>
              <strong>{{ totalExpenseFormatted }}</strong>
            </article>
            <article class="session-metric session-metric-highlight">
              <div class="session-label">Esperado</div>
              <strong>{{ expectedAmountFormatted }}</strong>
            </article>
          </div>

          <div class="session-note-box">
            <div v-if="incomeByMethod.length > 0" class="session-method-box">
              <span class="session-note-label">Ingresos por metodo</span>
              <div class="session-method-list">
                <div
                  v-for="item in incomeByMethod"
                  :key="`${item.method}-${item.amount}`"
                  class="session-method-row"
                >
                  <span>{{ getCashPaymentMethodLabel(item.method) }}</span>
                  <strong>{{ formatMoney(item.amount) }}</strong>
                </div>
              </div>
            </div>
            <div v-if="expenseByMethod.length > 0" class="session-method-box">
              <span class="session-note-label">Egresos por metodo</span>
              <div class="session-method-list">
                <div
                  v-for="item in expenseByMethod"
                  :key="`${item.method}-${item.amount}`"
                  class="session-method-row"
                >
                  <span>{{ getCashPaymentMethodLabel(item.method) }}</span>
                  <strong>{{ formatMoney(item.amount) }}</strong>
                </div>
              </div>
            </div>
            <span class="session-note-label">Notas actuales</span>
            <p>
              {{ closingNotes || 'Sin observaciones registradas en esta caja.' }}
            </p>
          </div>
        </div>
      </article>

      <section class="card card-form session-form-card" aria-labelledby="session-action-title">
        <div class="card-body session-panel-body">
          <div class="card-head">
            <div>
              <h2 id="session-action-title" class="card-title">Confirmar cierre</h2>
              <p class="card-subtitle">
                Ingresa el monto contado y deja un comentario si hubo diferencia.
              </p>
            </div>
          </div>

          <div class="session-form-field">
            <label class="form-label form-label-required" for="closingamount-id">Arqueo real</label>
            <input
              id="closingamount-id"
              type="number"
              min="0"
              step="0.01"
              class="form-control"
              v-model="closingAmountReal"
            />
          </div>

          <div class="session-difference" :class="`session-difference-${differenceTone}`">
            <span>Diferencia estimada</span>
            <strong>{{ formatMoney(sessionDifference) }}</strong>
          </div>

          <div class="session-form-field">
            <label class="form-label" for="closingnotes-id">Notas de cierre</label>
            <textarea
              id="closingnotes-id"
              rows="4"
              class="form-control"
              v-model="closingNotes"
            ></textarea>
          </div>

          <div class="session-form-field" v-if="!currentUserIsAdministrator">
            <label class="form-label form-label-required" for="adminusername-id">Usuario administrador</label>
            <input
              id="adminusername-id"
              type="text"
              class="form-control"
              v-model.trim="adminUsername"
              autocomplete="username"
            />
          </div>

          <div class="session-form-field">
            <label class="form-label form-label-required" for="adminpassword-id">
              {{ currentUserIsAdministrator ? 'Contraseña de administrador' : 'Contraseña del administrador' }}
            </label>
            <input
              id="adminpassword-id"
              type="password"
              class="form-control"
              v-model="adminPassword"
              autocomplete="current-password"
            />
          </div>

          <div class="card-actions">
            <button
              v-if="can('cash-movements.create')"
              class="btn btn-primary-cd"
              :disabled="closingBusy || closeGuard.disabled"
              @click="submitCloseCashSession"
            >
              {{ closingBusy ? 'Cerrando...' : 'Cerrar caja' }}
            </button>
          </div>
        </div>
      </section>
    </template>

    <template v-else>
      <article class="card session-summary-block" aria-labelledby="session-summary-title">
        <div class="card-body session-panel-body">
          <div class="card-head">
            <div>
              <h2 id="session-summary-title" class="card-title">No hay caja abierta</h2>
              <p class="card-subtitle">
                Abre una caja para habilitar ingresos y egresos manuales durante el turno actual.
              </p>
            </div>
            <span :class="getStatusBadgeClass('closed')">Caja cerrada</span>
          </div>

          <div class="session-closed-empty">
            <span class="las la-cash-register" aria-hidden="true"></span>
            <strong>Listo para iniciar un nuevo turno</strong>
            <p>Define el monto base y registra una nota opcional para dejar contexto operativo.</p>
          </div>
        </div>
      </article>

      <section class="card card-form session-form-card" aria-labelledby="session-action-title">
        <div class="card-body session-panel-body">
          <div class="card-head">
            <div>
              <h2 id="session-action-title" class="card-title">Abrir caja</h2>
              <p class="card-subtitle">
                Registra el monto de apertura con el que comenzará el turno.
              </p>
            </div>
          </div>

          <div class="session-form-field">
            <label class="form-label form-label-required" for="openingamount-id">Monto de apertura</label>
            <input
              id="openingamount-id"
              type="number"
              min="0"
              step="0.01"
              class="form-control"
              v-model="openingAmount"
            />
          </div>

          <div class="session-form-field">
            <label class="form-label" for="openingnotes-id">Notas</label>
            <textarea
              id="openingnotes-id"
              rows="4"
              class="form-control"
              v-model="openingNotes"
            ></textarea>
          </div>

          <div class="card-actions">
            <button
              v-if="can('cash-movements.create')"
              class="btn btn-primary-cd"
              :disabled="openingBusy || openGuard.disabled || !selectedBranchId"
              @click="submitOpenCashSession"
            >
              {{ openingBusy ? 'Abriendo...' : 'Abrir caja' }}
            </button>
          </div>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.session-layout {
  align-items: stretch;
}

.session-summary-block,
.session-form-card {
  min-width: 0;
  height: 100%;
}

.session-panel-body {
  display: grid;
  align-content: start;
  gap: var(--layout-gap-block);
}

.session-panel-body > .card-head {
  margin-bottom: 0;
}

.session-summary-block > .card-body,
.session-form-card > .card-body {
  height: 100%;
}

.session-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}

.session-metric {
  display: grid;
  gap: 0.35rem;
  padding: 1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--surface-radius-sm);
  background: var(--color-surface);
}

.session-metric strong {
  font-size: 1.1rem;
  color: var(--color-dark);
}

.session-metric-highlight {
  background: var(--color-info-soft);
  border-color: var(--color-info-border);
}

.session-label {
  color: var(--color-text-muted);
  font-size: 0.85rem;
  margin-bottom: 0;
}

.session-note-box {
  display: grid;
  gap: 0.35rem;
  padding: 1rem 1.1rem;
  border-radius: var(--surface-radius);
  background: var(--color-surface-muted);
  color: var(--color-secondary);
}

.session-method-box {
  display: grid;
  gap: 0.5rem;
  margin-bottom: 0.9rem;
  padding-bottom: 0.9rem;
  border-bottom: 1px solid var(--color-border);
}

.session-method-list {
  display: grid;
  gap: 0.4rem;
}

.session-method-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.session-method-row span {
  color: var(--color-text-muted);
  font-size: 0.9rem;
}

.session-method-row strong {
  font-size: 0.95rem;
}

.session-note-box p,
.session-note-label {
  margin: 0;
}

.session-note-label {
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--color-secondary);
}

.session-form-field {
  display: grid;
  gap: 0.35rem;
}

.session-difference {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.95rem 1rem;
  border-radius: var(--surface-radius-sm);
  font-weight: 700;
}

.session-difference strong {
  font-size: 1.05rem;
}

.session-difference-positive {
  background: color-mix(in srgb, var(--color-success) 12%, transparent);
  color: var(--color-success-hover);
}

.session-difference-negative {
  background: color-mix(in srgb, var(--color-error) 12%, transparent);
  color: var(--color-error-hover);
}

.session-difference-neutral {
  background: color-mix(in srgb, var(--color-info) 10%, transparent);
  color: var(--color-info-hover);
}

.session-closed-empty {
  display: grid;
  justify-items: start;
  gap: 0.5rem;
  padding: 1.1rem;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--surface-radius);
  background: var(--color-surface-muted);
}

.session-closed-empty span {
  font-size: 1.45rem;
  color: var(--color-info);
}

.session-closed-empty strong,
.session-closed-empty p {
  margin: 0;
}

.session-closed-empty p {
  color: var(--color-text-muted);
}

@media (min-width: 768px) {
  .session-layout {
    grid-template-columns: minmax(0, 1.45fr) minmax(320px, 0.9fr);
  }

  .session-card {
    margin-bottom: var(--section-stack-gap-lg);
  }
}

@media (min-width: 992px) {
  .session-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
