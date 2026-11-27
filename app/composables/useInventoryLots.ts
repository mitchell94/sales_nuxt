import type {
  InventoryEntryInput,
  InventoryLot,
  InventoryLotListQuery,
  InventoryMovement,
} from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'

type MutationOptions = { idempotencyKey?: string | null }

export const useInventoryLots = () => {
  const { api } = useApi()

  const getInventoryLots = async (query: InventoryLotListQuery = {}) => {
    const response = await api<{
      success: boolean
      lots: InventoryLot[]
      pagination?: PaginationMeta
    }>('/inventory/lots', {
      method: 'GET',
      query,
    })

    return response
  }

  const createInventoryEntry = async (data: InventoryEntryInput, options: MutationOptions = {}) => {
    const response = await api<{
      success: boolean
      movement: InventoryMovement
    }>('/inventory/entries', {
      method: 'POST',
      body: data,
      idempotencyKey: options.idempotencyKey,
    })

    return response
  }

  return {
    getInventoryLots,
    createInventoryEntry,
  }
}
