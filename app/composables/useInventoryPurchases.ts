import type {
  InventoryItemPresentation,
  Purchase,
  PurchaseInput,
  PurchaseListQuery,
} from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'

type MutationOptions = { idempotencyKey?: string | null }

export const useInventoryPurchases = () => {
  const { api } = useApi()

  const getPurchases = async (query: PurchaseListQuery = {}) => {
    const response = await api<{
      success: boolean
      purchases: Purchase[]
      pagination?: PaginationMeta
    }>('/inventory/purchases', {
      method: 'GET',
      query,
    })

    return response
  }

  const createPurchase = async (data: PurchaseInput, options: MutationOptions = {}) => {
    const response = await api<{
      success: boolean
      purchase: Purchase
    }>('/inventory/purchases', {
      method: 'POST',
      body: data,
      idempotencyKey: options.idempotencyKey,
    })

    return response
  }

  const updateDraftPurchase = async (
    id: string,
    data: Omit<PurchaseInput, 'receivedAt' | 'status'>,
    options: MutationOptions = {},
  ) => {
    const response = await api<{
      success: boolean
      purchase: Purchase
    }>(`/inventory/purchases/${id}`, {
      method: 'PATCH',
      body: data,
      idempotencyKey: options.idempotencyKey,
    })

    return response
  }

  const cancelDraftPurchase = async (id: string, options: MutationOptions = {}) => {
    const response = await api<{
      success: boolean
      purchase: Purchase
    }>(`/inventory/purchases/${id}/cancel`, {
      method: 'PATCH',
      idempotencyKey: options.idempotencyKey,
    })

    return response
  }

  const getInventoryItemPresentations = async (id: string) => {
    const response = await api<{
      success: boolean
      presentations: InventoryItemPresentation[]
    }>(`/inventory/items/${id}/presentations`, {
      method: 'GET',
    })

    return response
  }

  return {
    getPurchases,
    createPurchase,
    updateDraftPurchase,
    cancelDraftPurchase,
    getInventoryItemPresentations,
  }
}
