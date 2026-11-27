<script setup lang="ts">
// imports
import Swal from 'sweetalert2'
import ExpensePaymentModal from '~/components/home/expenses/ExpensePaymentModal.vue'
import Pagination from '~/components/home/Pagination.vue'
import type { Expense, ExpenseCategory, ExpenseCategoryOption, ExpenseStatus } from '~/types/expense'
import type { Supplier } from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'

// composables
const { cancelExpense, getExpenses, createExpense, reverseExpensePayment } = useExpense()
const { getSuppliers } = useInventorySuppliers()
const { formatDate } = useDate()
const { success, error } = useToast()
const { getRequestErrorMessage } = useRequestFeedback()
const { can } = useAuthorization()
const {
  translateExpenseCategory,
  translatePaymentMethod,
  translateStatus,
  getStatusBadgeClass,
} = useUiLabels()
const submitGuard = useSubmitGuard({ idempotent: true })

const categories: ExpenseCategoryOption[] = [
  { value: 'rent', label: 'Alquiler' },
  { value: 'utilities', label: 'Servicios básicos' },
  { value: 'payroll', label: 'Planilla' },
  { value: 'professional_fee', label: 'Honorarios profesionales' },
  { value: 'maintenance', label: 'Mantenimiento' },
  { value: 'supplies', label: 'Suministros' },
  { value: 'laboratory', label: 'Servicios externos' },
  { value: 'taxes', label: 'Impuestos' },
  { value: 'other', label: 'Otro' },
]
// data
const expenses = ref<Expense[]>([])
const pagination = ref<PaginationMeta | null>(null)
const { page, limit, nextPage, prevPage, changeLimit, getPaginationFallback } = usePagination()
const suppliers = ref<Supplier[]>([])
const statusFilter = ref<ExpenseStatus | ''>('')
const dateFrom = ref(formatDate().slice(0, 8) + '01')
const dateTo = ref(formatDate())
const selectedExpense = ref<Expense | null>(null)
const loading = ref(false)
const saving = ref(false)

const form = reactive({
  expenseDate: formatDate(),
  dueDate: '',
  category: 'other' as ExpenseCategory,
  description: '',
  documentType: '',
  documentNumber: '',
  supplierId: '',
  amount: '',
  notes: '',
})

// functions
const loadExpenses = async () => {
  loading.value = true
  try {
    const response = await getExpenses({
      dateFrom: dateFrom.value,
      dateTo: dateTo.value,
      status: statusFilter.value || null,
      page: String(page.value),
      limit: String(limit.value),
    })
    if (response.success) {
      expenses.value = response.expenses
      pagination.value = response.pagination ?? getPaginationFallback(response.expenses.length)
      if (pagination.value && page.value > pagination.value.totalPages && pagination.value.totalPages > 0) {
        page.value = pagination.value.totalPages
      }
    }
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudieron cargar los gastos'))
  } finally {
    loading.value = false
  }
}

const loadSuppliers = async () => {
  try {
    const response = await getSuppliers({ isActive: 'true', page: '1', limit: '100' })
    if (response.success) suppliers.value = response.suppliers
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudieron cargar los proveedores'))
  }
}

const resetForm = () => {
  Object.assign(form, {
    expenseDate: formatDate(), dueDate: '', category: 'other', description: '', documentType: '',
    documentNumber: '', supplierId: '', amount: '', notes: '',
  })
}

const submitExpense = async () => {
  await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
    const numericAmount = Number(form.amount)
    if (!form.expenseDate) return error('La fecha del gasto es obligatoria')
    if (!form.category) return error('La categoría es obligatoria')
    if (!form.description.trim()) return error('La descripción del gasto es obligatoria')
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return error('El monto del gasto debe ser mayor que 0')
    }

    try {
      const response = await createExpense({ ...form, supplierId: form.supplierId || null, dueDate: form.dueDate || null, amount: form.amount }, { idempotencyKey })
      if (response.success) {
        success('Gasto registrado')
        resetForm()
        await loadExpenses()
      }
    } catch (caughtError) {
      const status = (caughtError as any)?.response?.status
      if (!status || status >= 500) keepIdempotencyKey()
      error(getRequestErrorMessage(caughtError, 'No se pudo registrar el gasto'))
    }
  })
}

const openPayment = (expense: Expense) => {
  selectedExpense.value = expense
}

const closePayment = () => {
  selectedExpense.value = null
}

const handleExpensePaid = async () => {
  selectedExpense.value = null
  await loadExpenses()
}

const cancelPendingExpense = async (expense: Expense) => {
  const result = await Swal.fire({
    title: 'Cancelar gasto',
    text: 'El gasto quedará conservado en el historial y no afectará el resultado.',
    input: 'textarea',
    inputLabel: 'Motivo de cancelación',
    inputPlaceholder: 'Indica el motivo',
    showCancelButton: true,
    confirmButtonText: 'Cancelar gasto',
    cancelButtonText: 'Volver',
  })
  if (!result.isConfirmed || !String(result.value || '').trim()) return
  try {
    await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
      try {
        await cancelExpense(expense.id, String(result.value).trim(), { idempotencyKey })
        success('Gasto cancelado')
        await loadExpenses()
      } catch (caughtError) {
        const status = (caughtError as any)?.response?.status
        const code = (caughtError as any)?.data?.code || (caughtError as any)?.response?._data?.code
        if (!status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS') keepIdempotencyKey()
        throw caughtError
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo cancelar el gasto'))
  }
}

const reversePayment = async (expense: Expense, paymentId: string) => {
  const result = await Swal.fire({
    title: 'Revertir pago',
    text: 'Se registrará un ingreso compensatorio en la caja abierta.',
    input: 'textarea',
    inputLabel: 'Motivo del reverso',
    inputPlaceholder: 'Indica el motivo',
    showCancelButton: true,
    confirmButtonText: 'Revertir pago',
    cancelButtonText: 'Volver',
  })
  if (!result.isConfirmed || !String(result.value || '').trim()) return
  try {
    await submitGuard.submit(async ({ idempotencyKey, keepIdempotencyKey }) => {
      try {
        await reverseExpensePayment(
          expense.id,
          paymentId,
          { date: formatDate(), reason: String(result.value).trim() },
          { idempotencyKey },
        )
        success('Pago revertido')
        await loadExpenses()
      } catch (caughtError) {
        const status = (caughtError as any)?.response?.status
        const code = (caughtError as any)?.data?.code || (caughtError as any)?.response?._data?.code
        if (!status || status >= 500 || code === 'IDEMPOTENCY_IN_PROGRESS') keepIdempotencyKey()
        throw caughtError
      }
    })
  } catch (caughtError) {
    error(getRequestErrorMessage(caughtError, 'No se pudo revertir el pago'))
  }
}

const formatCurrency = (value: number) => new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
const categoryLabel = (value: string) => translateExpenseCategory(value)
// computed
const totalAmount = computed(() => expenses.value.reduce((sum, expense) => sum + expense.amount, 0))
const totalBalance = computed(() => expenses.value.reduce((sum, expense) => sum + expense.balance, 0))

// watchers
watch([dateFrom, dateTo, statusFilter], () => {
  if (page.value !== 1) {
    page.value = 1
    return
  }
  loadExpenses()
})
watch([page, limit], loadExpenses)

// lifecycle
onMounted(() => { loadExpenses(); loadSuppliers() })
</script>

<template>
  <section class="section-container">
    <div v-if="can('expenses.create')" class="card card-form">
      <div class="card-body">
        <div class="card-head">
          <div><h2 class="card-title">Registrar gasto</h2><p class="card-subtitle">El registro no altera caja hasta que se registre su pago.</p></div>
        </div>
        <div class="row gx-3">
          <div class="col-md-3">
            <label class="form-label form-label-required">Fecha</label>
            <input v-model="form.expenseDate" type="date" class="form-control" />
          </div>
          <div class="col-md-3 mt-3 mt-md-0">
            <label class="form-label">Vencimiento</label>
            <input v-model="form.dueDate" type="date" class="form-control" />
          </div>
          <div class="col-md-3 mt-3 mt-md-0">
            <label class="form-label form-label-required">Categoría</label>
            <select v-model="form.category" class="form-select">
              <option v-for="item in categories" :key="item.value" :value="item.value">{{ item.label }}</option>
            </select>
          </div>
          <div class="col-md-3 mt-3 mt-md-0">
            <label class="form-label form-label-required">Monto</label>
            <input v-model="form.amount" type="number" min="0.01" step="0.01" class="form-control" />
          </div>
        </div>
        <div class="row gx-3">
          <div class="col-md-6 mt-3">
            <label class="form-label form-label-required">Descripción</label>
            <input v-model="form.description" class="form-control" placeholder="Ej. servicio de internet" />
          </div>
          <div class="col-md-3 mt-3">
            <label class="form-label">Proveedor</label>
            <select v-model="form.supplierId" class="form-select">
              <option value="">Sin proveedor</option>
              <option v-for="supplier in suppliers" :key="supplier.id" :value="supplier.id">{{ supplier.name }}</option>
            </select>
          </div>
          <div class="col-md-3 mt-3">
            <label class="form-label">Tipo de comprobante</label>
            <input v-model="form.documentType" class="form-control" placeholder="Factura, recibo..." />
          </div>
        </div>
        <div class="row gx-3">
          <div class="col-md-4 mt-3">
            <label class="form-label">N.° comprobante</label>
            <input v-model="form.documentNumber" class="form-control" />
          </div>
          <div class="col-md-8 mt-3">
            <label class="form-label">Notas</label>
            <textarea v-model="form.notes" class="form-control" rows="2"></textarea>
          </div>
        </div>
        <div class="card-actions"><button class="btn btn-primary-cd" :disabled="saving || !form.description || !form.amount" @click="submitExpense">Guardar</button></div>
      </div>
    </div>

    <div class="card card-form">
      <div class="card-body">
        <div class="card-head"><div><h2 class="card-title">Gastos y cuentas por pagar</h2><p class="card-subtitle">Las compras de inventario se mantienen fuera de este listado.</p></div><div class="d-flex gap-2"><span class="badge text-bg-light">En esta página · {{ formatCurrency(totalAmount) }}</span><span class="badge text-bg-warning">Pendiente en esta página · {{ formatCurrency(totalBalance) }}</span></div></div>
        <div class="row gx-3 mb-3"><div class="col-md-3"><label class="form-label">Desde</label><input v-model="dateFrom" type="date" class="form-control" /></div><div class="col-md-3 mt-3 mt-md-0"><label class="form-label">Hasta</label><input v-model="dateTo" type="date" class="form-control" /></div><div class="col-md-3 mt-3 mt-md-0"><label class="form-label">Estado</label><select v-model="statusFilter" class="form-select"><option value="">Todos</option><option value="pending">Pendientes</option><option value="paid">Pagados</option></select></div></div>
        <div v-if="loading" class="empty-box">Cargando gastos...</div>
        <div v-else-if="!expenses.length" class="empty-box">No hay gastos en el periodo.</div>
        <div v-else class="table-responsive">
          <table class="table table-sm cd-data-table">
            <thead>
              <tr>
                <th>FECHA</th>
                <th>CONCEPTO</th>
                <th>CATEGORÍA</th>
                <th>PROVEEDOR</th>
                <th>MONTO</th>
                <th>SALDO</th>
                <th>ESTADO</th>
                <th>ACCIÓN</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="expense in expenses" :key="expense.id">
                <tr>
                  <td>{{ expense.expenseDate }}</td>
                  <td>
                    <strong>{{ expense.description }}</strong>
                    <small v-if="expense.documentNumber" class="d-block text-muted">
                      {{ expense.documentType || 'Comprobante' }} {{ expense.documentNumber }}
                    </small>
                  </td>
                  <td>{{ categoryLabel(expense.category) }}</td>
                  <td>{{ expense.supplierName || '-' }}</td>
                  <td>{{ formatCurrency(expense.amount) }}</td>
                  <td>{{ formatCurrency(expense.balance) }}</td>
                  <td>
                    <span :class="getStatusBadgeClass(expense.status)">
                      {{ translateStatus(expense.status) }}
                    </span>
                  </td>
                  <td>
                    <div class="d-flex flex-wrap gap-1">
                      <button
                        v-if="can('expenses.pay') && expense.balance > 0 && expense.status !== 'cancelled'"
                        class="btn btn-sm btn-out-secondary-cd"
                        @click="openPayment(expense)"
                      >
                        Registrar pago
                      </button>
                      <button
                        v-if="can('expenses.cancel') && expense.paidAmount === 0 && expense.status === 'pending'"
                        class="btn btn-sm btn-out-error-cd"
                        @click="cancelPendingExpense(expense)"
                      >
                        Cancelar
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="expense.payments.length">
                  <td colspan="8" class="expense-payments-cell">
                    <div class="small text-muted mb-1">Pagos registrados</div>
                    <div v-for="item in expense.payments" :key="item.id" class="expense-payment-row">
                      <span>
                        {{ item.date }} · {{ translatePaymentMethod(item.method) }} · {{ formatCurrency(item.amount) }}
                        <span v-if="item.reversedAt" class="text-muted"> · Revertido</span>
                      </span>
                      <button
                        v-if="can('expenses.reverse-payment') && !item.reversedAt"
                        class="btn btn-sm btn-out-error-cd"
                        @click="reversePayment(expense, item.id)"
                      >
                        Revertir
                      </button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <Pagination
          v-if="!loading && pagination"
          class="mt-3"
          :pagination="pagination"
          @prev="prevPage"
          @next="() => nextPage(pagination)"
          @change-limit="changeLimit"
        />
      </div>
    </div>

    <ExpensePaymentModal
      v-if="selectedExpense"
      :expense="selectedExpense"
      @close="closePayment"
      @paid="handleExpensePaid"
    />
  </section>
</template>

<style scoped>
.expense-payments-cell {
  background: var(--dashboard-card-bg);
}

.expense-payment-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.35rem 0;
  border-bottom: 1px solid var(--color-border-soft);
}

.expense-payment-row:last-child {
  border-bottom: 0;
}
</style>
