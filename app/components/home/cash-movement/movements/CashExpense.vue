<script setup lang="ts">
// imports
import Swal from 'sweetalert2'
import Pagination from '~/components/home/Pagination.vue'
import type { CashMovementItem } from '~/composables/useCashMovement'
import type { PaginationMeta } from '~/types/pagination'

type CashMovementUI = CashMovementItem & {
  direction: 'expense'
  amount: string
  method: string
}

// composables
const {
  getCashMovements,
  refreshCashState,
  createCashMovement,
  invalidateCashMovement,
} = useCashMovement()
const { formatDate } = useDate()
const { success, error, warning } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const { canAny } = useAuthorization()
const { getStatusBadgeClass, translateStatus } = useUiLabels()
const submitGuard = useSubmitGuard({ idempotent: true })

// stores
const cashStore = useCashStore()

const paymentMethods = {
  cash: 'EFECTIVO',
  card: 'TARJETA',
  transfer: 'TRANSFERENCIA',
  yape: 'YAPE',
  plin: 'PLIN',
}

// data
const cashMovements = ref<CashMovementUI[]>([])
const pagination = ref<PaginationMeta | null>(null)
const { page, limit, nextPage, prevPage, changeLimit, getPaginationFallback } = usePagination()

const dateForList = ref(formatDate())
const dateForSave = ref(formatDate())
const concept = ref<string>('')
const amount = ref<string>('')
const paymentMethod = ref<'cash' | 'card' | 'transfer' | 'yape' | 'plin'>('cash')

const isDisabled = ref(true)

// functions
const shouldKeepIdempotencyKey = (caughtError: any) => {
  const status = caughtError?.response?.status
  const code = caughtError?.data?.code || caughtError?.response?._data?.code
  return !status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS'
}

const loadCashMovements = async () => {
  const response = await getCashMovements({
    branchId: cashStore.currentSession?.branchId,
    date: dateForList.value,
    direction: 'expense',
    page: String(page.value),
    limit: String(limit.value),
  })

  if (response.success) {
    cashMovements.value = response.cashMovements.map((cm): CashMovementUI => ({
      ...cm,
      direction: 'expense',
      status: cm.status ?? (cm.invalidatedAt ? 'invalidated' : 'active'),
      amount: Number(cm.amount).toFixed(2),
      method: cm.paymentMethod ? paymentMethods[cm.paymentMethod] : 'SIN MÉTODO',
    }))
    pagination.value = response.pagination ?? getPaginationFallback(response.cashMovements.length)
  }
}

const resetAndLoadCashMovements = () => {
  if (page.value !== 1) {
    page.value = 1
    return
  }

  loadCashMovements()
}

const submitCreateCashMovement = async () => {
  await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
    if (!hasSession.value) {
      warning('Debes abrir una caja antes de registrar egresos manuales')
      return
    }

    const trimmedConcept = concept.value.trim()
    const numericAmount = Number(amount.value)
    if (!dateForSave.value || !trimmedConcept || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      warning('Completa la fecha, el concepto y un monto mayor que 0')
      return
    }

    try {
      const response = await createCashMovement({
        branchId: cashStore.currentSession?.branchId || '',
        direction: 'expense',
        date: dateForSave.value,
        concept: trimmedConcept,
        amount: amount.value,
        paymentMethod: paymentMethod.value,
      }, {
        idempotencyKey,
      })

      if (response.success) {
        await Promise.all([loadCashMovements(), refreshCashState()])
        success('Movimiento registrado')
        dateForSave.value = formatDate()
        concept.value = ''
        amount.value = ''
        paymentMethod.value = 'cash'
      }
    } catch (caughtError) {
      if (shouldKeepIdempotencyKey(caughtError)) keepIdempotencyKey()
      error(getRequestErrorMessage(caughtError, 'No se pudo registrar el egreso'))
    }
  })
}

const submitInvalidateCashMovement = async (movement: CashMovementUI, reason: string) => {
  const response = await invalidateCashMovement(movement.id, {
    reason: reason.trim() || null,
  })

  if (response.success) {
    await Promise.all([loadCashMovements(), refreshCashState()])
    success('Movimiento invalidado')
  }
}

const openInvalidate = async (movement: CashMovementUI) => {
  const result = await Swal.fire({
    title: 'Invalidar el movimiento de caja',
    text: 'El movimiento seguirá visible en el historial y dejará de sumar en caja.',
    icon: 'warning',
    input: 'textarea',
    inputLabel: 'Motivo de invalidación',
    inputPlaceholder: 'Describe por qué debe invalidarse este movimiento',
    showCancelButton: true,
    confirmButtonText: 'Sí, invalidar',
    cancelButtonText: 'Cancelar',
  })

  if (result.isConfirmed) {
    try {
      await submitInvalidateCashMovement(movement, String(result.value || ''))
    } catch (caughtError) {
      error(getRequestErrorMessage(caughtError, 'No se pudo invalidar el movimiento'))
    }
  }
}

// computed
const currentSession = computed(() => cashStore.currentSession)
const hasSession = computed(() => !!currentSession.value)

const canCreateExpense = computed(() => canAny(['cash-movements.create']))
const canDeleteExpense = computed(() => canAny(['cash-movements.remove']))

const totalAmount = computed(() =>
  cashMovements.value
    .reduce(
      (total: number, movement: CashMovementUI) =>
        movement.status === 'invalidated' ? total : total + Number(movement.amount),
      0,
    )
    .toFixed(2),
)

// watchers
watch(
  [dateForSave, concept, amount],
  ([newDateForSave, newConcept, newAmount]) => {
    isDisabled.value = !(
      newDateForSave
      && newConcept.trim()
      && Number.isFinite(Number(newAmount))
      && Number(newAmount) > 0
    )
  },
  { immediate: true },
)

watch([page, limit], () => {
  loadCashMovements()
})

// lifecycle
onMounted(() => {
  loadCashMovements()
})
</script>

<template>
  <div class="section-container movement-layout">
    <div class="expense-form">
      <div class="card card-form">
        <div class="card-body cd-form-stack">
          <div>
            <label class="form-label form-label-required" for="expensesavedate-id">Fecha</label>
            <input
              type="date"
              id="expensesavedate-id"
              class="form-control"
              :max="formatDate()"
              v-model="dateForSave"
            />
          </div>
          <div class="mt-3">
            <label class="form-label form-label-required" for="expenseconcept-id">Concepto</label>
            <textarea id="expenseconcept-id" rows="1" class="form-control" v-model="concept"></textarea>
          </div>
          <div class="mt-3">
            <label class="form-label form-label-required" for="expensemethod-id">Método</label>
            <select id="expensemethod-id" class="form-select" v-model="paymentMethod">
              <option value="cash">EFECTIVO</option>
              <option value="card">TARJETA</option>
              <option value="transfer">TRANSFERENCIA</option>
              <option value="yape">YAPE</option>
              <option value="plin">PLIN</option>
            </select>
          </div>
          <div class="mt-3">
            <label class="form-label form-label-required" for="expenseamount-id">Monto (S/)</label>
            <input id="expenseamount-id" type="number" class="form-control" v-model="amount" />
          </div>
          <div class="card-actions">
            <button
              v-if="canCreateExpense"
              class="btn btn-primary-cd"
              :disabled="isDisabled || !hasSession || submitGuard.disabled"
              @click="submitCreateCashMovement"
            >
              <span class="las la-arrow-circle-up me-1" aria-hidden="true"></span>Registrar egreso
            </button>
          </div>
          <div v-if="!hasSession" class="cd-inline-message cd-inline-message-error">
            No hay una caja abierta para registrar egresos manuales.
          </div>
        </div>
      </div>
    </div>

    <div class="expense-list">
      <div class="card card-form">
        <div class="card-body cd-form-stack">
          <div>
            <label class="form-label" for="expenselistdate-id">Fecha</label>
            <input
              id="expenselistdate-id"
              type="date"
              class="form-control"
              :max="formatDate()"
              v-model="dateForList"
              @change="resetAndLoadCashMovements"
            />
          </div>
          <div class="small text-muted mt-3">
            Los movimientos invalidados permanecen en el historial y no suman al total vigente.
          </div>
          <div class="table-responsive">
            <table class="table table-sm table-bordered cd-data-table">
              <thead class="table-light">
                <tr>
                  <th>#</th>
                  <th>CONCEPTO</th>
                  <th>MÉTODO</th>
                  <th>TIPO</th>
                  <th>ESTADO</th>
                  <th>MONTO</th>
                  <th v-if="canDeleteExpense" class="table-actions">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(item, index) in cashMovements"
                  :key="item.id"
                  :class="{ 'movement-invalidated': item.status === 'invalidated' }"
                >
                  <td>{{ index + 1 }}</td>
                  <td>
                    <div>{{ item.concept }}</div>
                    <div v-if="item.status === 'invalidated' && item.invalidationReason" class="movement-note">
                      Motivo: {{ item.invalidationReason }}
                    </div>
                  </td>
                  <td>{{ item.method }}</td>
                  <td>{{ item.type === 'manual' ? 'MANUAL' : 'AUTOMÁTICO' }}</td>
                  <td>
                    <span :class="getStatusBadgeClass(item.status ?? 'active')">
                      {{ translateStatus(item.status ?? 'active') }}
                    </span>
                  </td>
                  <td class="text-nowrap">S/ {{ item.amount }}</td>
                  <td v-if="canDeleteExpense" class="table-actions">
                    <button
                      v-if="item.type === 'manual' && item.status !== 'invalidated'"
                      class="btn btn-sm btn-out-error-cd"
                      title="Invalidar egreso"
                      aria-label="Invalidar egreso"
                      @click="openInvalidate(item)"
                    >
                      <i class="las la-ban" aria-hidden="true"></i>
                    </button>
                  </td>
                </tr>
                <tr class="fw-medium">
                  <td colspan="5">EGRESO TOTAL VIGENTE</td>
                  <td :colspan="canDeleteExpense ? 2 : 1" class="text-nowrap">S/ {{ totalAmount }}</td>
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
            @changeLimit="changeLimit"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.movement-layout {
  grid-template-areas: 'ef' 'el';
  grid-template-columns: 1fr;
  padding-bottom: 0;
}

.expense-form {
  grid-area: ef;
}

.expense-list {
  grid-area: el;
  min-width: 0;
}

.table {
  min-width: 568px;
}

.movement-invalidated {
  color: var(--color-text-muted);
}

.movement-note {
  font-size: 0.8rem;
}

@media (min-width: 992px) {
  .movement-layout {
    grid-template-areas: 'ef el el';
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
