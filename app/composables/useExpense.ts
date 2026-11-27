import type { Expense, ExpenseCategory, ExpenseStatus } from '~/types/expense'
import type { PaginationMeta } from '~/types/pagination'

type MutationOptions = { idempotencyKey?: string | null }

export const useExpense = () => {
  const { api } = useApi()

  const getExpenses = async (query: {
    dateFrom?: string
    dateTo?: string
    status?: ExpenseStatus | null
    category?: ExpenseCategory | null
    page?: string
    limit?: string
  } = {}) => api<{
    success: boolean
    expenses: Expense[]
    pagination?: PaginationMeta
  }>('/expenses', { method: 'GET', query })

  const createExpense = async (data: {
    supplierId?: string | null
    expenseDate: string
    dueDate?: string | null
    category: ExpenseCategory
    description: string
    documentType?: string | null
    documentNumber?: string | null
    amount: string | number
    notes?: string | null
  }, options: MutationOptions = {}) => api<{
    success: boolean
    expense: Expense
  }>('/expenses', { method: 'POST', body: data, idempotencyKey: options.idempotencyKey })

  const payExpense = async (id: string, data: {
    date: string
    amount: string | number
    method: string
    notes?: string | null
  }, options: MutationOptions = {}) => api<{
    success: boolean
    payment: Expense['payments'][number]
    expense: Pick<Expense, 'id' | 'amount' | 'paidAmount' | 'balance' | 'status'>
  }>(`/expenses/${id}/payments`, { method: 'POST', body: data, idempotencyKey: options.idempotencyKey })

  const cancelExpense = async (id: string, reason: string, options: MutationOptions = {}) => api<{
    success: boolean
    expense: { id: string; status: string }
  }>(`/expenses/${id}/cancel`, { method: 'POST', body: { reason }, idempotencyKey: options.idempotencyKey })

  const reverseExpensePayment = async (expenseId: string, paymentId: string, data: {
    date: string
    reason: string
  }, options: MutationOptions = {}) => api<{
    success: boolean
    payment: { id: string; amount: number; reversedAt: string; reversalReason: string }
    expense: Pick<Expense, 'id' | 'amount' | 'paidAmount' | 'balance' | 'status'>
  }>(`/expenses/${expenseId}/payments/${paymentId}/reverse`, { method: 'POST', body: data, idempotencyKey: options.idempotencyKey })

  return { cancelExpense, createExpense, getExpenses, payExpense, reverseExpensePayment }
}
