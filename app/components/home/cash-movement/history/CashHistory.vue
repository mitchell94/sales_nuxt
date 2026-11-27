<script setup lang="ts">
// imports
import Pagination from '~/components/home/Pagination.vue'
import type { PaginationMeta } from '~/types/pagination'
import { getCashPaymentMethodLabel, getSortedCashMethodTotals } from '~/utils/cashPaymentMethods'
import { formatInstant } from '~/utils/temporal'

// composables
const { getSessionHistory } = useCashMovement()
const { getRequestErrorMessage } = useRequestFeedback()
const { error } = useToast()
const { getStatusBadgeClass, translateStatus } = useUiLabels()
type CashSessionHistoryItem = ReturnType<typeof useCashStore>['history'][number]

// data
const sessions = ref<CashSessionHistoryItem[]>([])
const pagination = ref<PaginationMeta | null>(null)
const isLoading = ref(false)
const { page, limit, nextPage, prevPage, changeLimit, getPaginationFallback } = usePagination()

// functions
const loadHistory = async () => {
  isLoading.value = true
  try {
    const response = await getSessionHistory({ page: String(page.value), limit: String(limit.value) })
    if (!response.success) return

    sessions.value = response.cashSessions
    pagination.value = response.pagination ?? getPaginationFallback(response.cashSessions.length)
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo cargar el historial de cajas'))
  } finally {
    isLoading.value = false
  }
}

const formatMoney = (amount: number | null | undefined) => `S/ ${Number(amount ?? 0).toFixed(2)}`
const getIncomeByMethod = (session: CashSessionHistoryItem) =>
  getSortedCashMethodTotals(session.totals.incomeByMethod)
const getExpenseByMethod = (session: CashSessionHistoryItem) =>
  getSortedCashMethodTotals(session.totals.expenseByMethod)

// watchers
watch([page, limit], loadHistory)

// lifecycle
onMounted(loadHistory)
onActivated(loadHistory)
</script>

<template>
  <div class="section-container">
    <div class="card">
      <div class="card-body">
        <div class="card-head">
          <div>
            <h2 class="card-title">Historial de cajas</h2>
            <p class="card-subtitle">
              Consulta aperturas, cierres, diferencias y montos registrados por turno.
            </p>
          </div>
        </div>

        <div v-if="isLoading" class="empty-box">Cargando historial de cajas...</div>
        <div v-else class="table-responsive">
          <table class="table table-sm table-bordered cd-data-table">
            <thead class="table-light">
              <tr>
                <th>APERTURA</th>
                <th>CIERRE</th>
                <th>INICIAL</th>
                <th>INGRESOS</th>
                <th>DETALLE INGRESOS</th>
                <th>EGRESOS</th>
                <th>DETALLE EGRESOS</th>
                <th>ESPERADO</th>
                <th>REAL</th>
                <th>DIF.</th>
                <th>ESTADO</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in sessions" :key="item.id">
                <td>{{ formatInstant(item.openedAt) }}</td>
                <td>{{ formatInstant(item.closedAt) }}</td>
                <td>S/ {{ item.openingAmount.toFixed(2) }}</td>
                <td>S/ {{ item.totals.income.toFixed(2) }}</td>
                <td>
                  <div v-if="getIncomeByMethod(item).length > 0" class="history-methods">
                    <div v-for="method in getIncomeByMethod(item)" :key="`${item.id}-${method.method}-${method.amount}`" class="history-method-row">
                      <span>{{ getCashPaymentMethodLabel(method.method) }}</span>
                      <strong>{{ formatMoney(method.amount) }}</strong>
                    </div>
                  </div>
                  <span v-else class="text-muted">Sin desglose</span>
                </td>
                <td>S/ {{ item.totals.expense.toFixed(2) }}</td>
                <td>
                  <div v-if="getExpenseByMethod(item).length > 0" class="history-methods">
                    <div v-for="method in getExpenseByMethod(item)" :key="`${item.id}-expense-${method.method}-${method.amount}`" class="history-method-row">
                      <span>{{ getCashPaymentMethodLabel(method.method) }}</span>
                      <strong>{{ formatMoney(method.amount) }}</strong>
                    </div>
                  </div>
                  <span v-else class="text-muted">Sin desglose</span>
                </td>
                <td>S/ {{ item.expectedAmount.toFixed(2) }}</td>
                <td>
                  {{
                    item.closingAmountReal != null ? `S/ ${item.closingAmountReal.toFixed(2)}` : '-'
                  }}
                </td>
                <td>
                  {{ item.differenceAmount != null ? `S/ ${item.differenceAmount.toFixed(2)}` : '-' }}
                </td>
                <td>
                  <span :class="getStatusBadgeClass(item.status)">
                    {{ translateStatus(item.status) }}
                  </span>
                </td>
              </tr>
              <tr v-if="sessions.length === 0">
                <td colspan="11" class="text-center text-muted">Sin sesiones registradas</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Pagination
          v-if="pagination"
          class="mt-3"
          :pagination="pagination"
          @prev="prevPage"
          @next="() => nextPage(pagination)"
          @change-limit="changeLimit"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.history-methods {
  display: grid;
  gap: 0.3rem;
  min-width: 11rem;
}

.history-method-row {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.8rem;
}

.history-method-row span {
  color: var(--color-text-muted);
}

</style>
