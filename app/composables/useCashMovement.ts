import type { CashSessionSummary, PaymentMethod } from '~/types/cash'
import type { PaginationMeta } from '~/types/pagination'

type CashMovementDirection = 'income' | 'expense'
type MutationOptions = { idempotencyKey?: string | null }

export type CashMovementItem = {
  id: string
  paymentId?: string | null
  direction: CashMovementDirection
  type: 'automatic' | 'manual'
  status?: 'active' | 'invalidated'
  category?: string | null
  date: string
  concept: string
  description?: string
  amount: string
  paymentMethod: PaymentMethod | null
  invalidatedAt?: string | null
  invalidatedByUserId?: string | null
  invalidationReason?: string | null
  createdAt?: string
}

export const useCashMovement = () => {
  const { api } = useApi()
  const cashStore = useCashStore()

  const getCurrentSession = async (branchId?: string) => {
    const response = await api<{ success: boolean; cashSession: CashSessionSummary | null }>(
      '/cash-movements/current-session',
      {
        method: 'GET',
        query: branchId ? { branchId } : undefined,
      },
    )

    return response
  }

  const getSessionHistory = async (query: { page?: string; limit?: string } = {}) => {
    const response = await api<{ success: boolean; cashSessions: CashSessionSummary[]; pagination?: PaginationMeta }>(
      '/cash-movements/sessions',
      {
        method: 'GET',
        query,
      },
    )

    return response
  }

  const refreshCashState = async (branchId?: string) => {
    const [currentSessionResponse, sessionHistoryResponse] = await Promise.all([
      getCurrentSession(branchId),
      getSessionHistory({ ...(branchId ? { branchId } : {}), page: '1', limit: '10' }),
    ])

    if (currentSessionResponse.success) {
      currentSessionResponse.cashSession
        ? cashStore.setCurrentSession(currentSessionResponse.cashSession)
        : cashStore.clearCurrentSession()
    }

    if (sessionHistoryResponse.success) {
      cashStore.setHistory(sessionHistoryResponse.cashSessions)
    }

    return {
      currentSessionResponse,
      sessionHistoryResponse,
    }
  }

  const openSession = async (data: { branchId: string; openingAmount: string; notes: string }, options: MutationOptions = {}) => {
    const response = await api<{ success: boolean }>('/cash-movements/open-session', {
      method: 'POST',
      body: data,
      idempotencyKey: options.idempotencyKey,
    })

    return response
  }

  const closeSession = async (data: {
    closingAmountReal: string
    notes: string
    adminUsername: string | null
    adminPassword: string
  }, options: MutationOptions = {}) => {
    const response = await api<{ success: boolean }>('/cash-movements/close-session', {
      method: 'POST',
      body: data,
      idempotencyKey: options.idempotencyKey,
    })

    return response
  }

  const getCashMovements = async (data: { branchId?: string; date: string; direction: CashMovementDirection; page?: string; limit?: string }) => {
    const response = await api<{ success: boolean; cashMovements: CashMovementItem[]; pagination?: PaginationMeta }>(
      '/cash-movements',
      {
        method: 'GET',
        query: data,
      },
    )

    return response
  }

  const createCashMovement = async (data: {
    branchId: string
    direction: CashMovementDirection
    date: string
    concept: string
    amount: string
    paymentMethod: PaymentMethod
  }, options: MutationOptions = {}) => {
    const response = await api<{ success: boolean }>('/cash-movements', {
      method: 'POST',
      body: data,
      idempotencyKey: options.idempotencyKey,
    })

    return response
  }

  const invalidateCashMovement = async (id: string, data: { reason?: string | null }) => {
    const response = await api<{ success: boolean }>(`/cash-movements/${id}/invalidate`, {
      method: 'PATCH',
      body: data,
    })

    return response
  }

  return {
    getCurrentSession,
    getSessionHistory,
    refreshCashState,
    openSession,
    closeSession,
    getCashMovements,
    createCashMovement,
    invalidateCashMovement,
  }
}
