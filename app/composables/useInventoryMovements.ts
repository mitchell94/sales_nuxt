import type {
  InventoryMovement,
  InventoryMovementListQuery,
  InventoryOutputInput,
} from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'

type MutationOptions = { idempotencyKey?: string | null }

export const useInventoryMovements = () => {
  const { api } = useApi()

  const getInventoryMovements = async (query: InventoryMovementListQuery = {}) => {
    const response = await api<{
      success: boolean
      movements: InventoryMovement[]
      pagination?: PaginationMeta
    }>('/inventory/movements', {
      method: 'GET',
      query,
    })

    return response
  }

  const createInventoryMovement = async (data: InventoryOutputInput, options: MutationOptions = {}) => {
    const response = await api<{
      success: boolean
      movement: InventoryMovement
    }>('/inventory/movements', {
      method: 'POST',
      body: data,
      idempotencyKey: options.idempotencyKey,
    })

    return response
  }

  return {
    getInventoryMovements,
    createInventoryMovement,
  }
}
