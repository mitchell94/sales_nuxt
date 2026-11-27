import type {
  InventoryItem,
  InventoryItemDetail,
  InventoryItemListQuery,
  InventoryItemHistoryQuery,
  InventoryLot,
  InventoryMovement,
  InventoryItemPresentation,
  InventoryItemPresentationUpsertInput,
  InventoryItemUpsertInput,
} from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'

export const useInventoryItems = () => {
  const { api } = useApi()

  const getInventoryItems = async (query: InventoryItemListQuery = {}) => {
    const response = await api<{
      success: boolean
      items: InventoryItem[]
      pagination?: PaginationMeta
    }>('/inventory/items', {
      method: 'GET',
      query,
    })

    return response
  }

  const getInventoryItem = async (id: string) => {
    const response = await api<{
      success: boolean
      item: InventoryItemDetail
    }>(`/inventory/items/${id}`, {
      method: 'GET',
    })

    return response
  }

  const getInventoryItemSummary = async (id: string) => {
    return await api<{
      success: boolean
      item: InventoryItem
    }>(`/inventory/items/${id}/summary`, { method: 'GET' })
  }

  const getInventoryItemLots = async (id: string, query: InventoryItemHistoryQuery = {}) => {
    return await api<{
      success: boolean
      lots: InventoryLot[]
      pagination?: PaginationMeta
    }>(`/inventory/items/${id}/lots`, { method: 'GET', query })
  }

  const getInventoryItemMovements = async (
    id: string,
    query: InventoryItemHistoryQuery = {},
  ) => {
    return await api<{
      success: boolean
      movements: InventoryMovement[]
      pagination?: PaginationMeta
    }>(`/inventory/items/${id}/movements`, { method: 'GET', query })
  }

  const createInventoryItem = async (data: InventoryItemUpsertInput) => {
    const response = await api<{
      success: boolean
      item: InventoryItem
    }>('/inventory/items', {
      method: 'POST',
      body: data,
    })

    return response
  }

  const updateInventoryItem = async (id: string, data: InventoryItemUpsertInput) => {
    const response = await api<{
      success: boolean
      item: InventoryItem
    }>(`/inventory/items/${id}`, {
      method: 'PATCH',
      body: data,
    })

    return response
  }

  const deactivateInventoryItem = async (id: string) => {
    const response = await api<{ success: boolean }>(`/inventory/items/${id}/deactivate`, {
      method: 'PATCH',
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

  const createInventoryItemPresentation = async (
    id: string,
    data: InventoryItemPresentationUpsertInput,
  ) => {
    const response = await api<{
      success: boolean
      presentation: InventoryItemPresentation
    }>(`/inventory/items/${id}/presentations`, {
      method: 'POST',
      body: data,
    })

    return response
  }

  const updateInventoryItemPresentation = async (
    id: string,
    data: InventoryItemPresentationUpsertInput,
  ) => {
    const response = await api<{
      success: boolean
      presentation: InventoryItemPresentation
    }>(`/inventory/presentations/${id}`, {
      method: 'PATCH',
      body: data,
    })

    return response
  }

  const deactivateInventoryItemPresentation = async (id: string) => {
    const response = await api<{ success: boolean }>(`/inventory/presentations/${id}/deactivate`, {
      method: 'PATCH',
    })

    return response
  }

  return {
    getInventoryItems,
    getInventoryItem,
    getInventoryItemSummary,
    getInventoryItemLots,
    getInventoryItemMovements,
    createInventoryItem,
    updateInventoryItem,
    deactivateInventoryItem,
    getInventoryItemPresentations,
    createInventoryItemPresentation,
    updateInventoryItemPresentation,
    deactivateInventoryItemPresentation,
  }
}
