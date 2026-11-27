import type { Supplier, SupplierListQuery, SupplierUpsertInput } from '~/types/inventory'
import type { PaginationMeta } from '~/types/pagination'

export const useInventorySuppliers = () => {
  const { api } = useApi()

  const getSuppliers = async (query: SupplierListQuery = {}) => {
    const response = await api<{
      success: boolean
      suppliers: Supplier[]
      pagination?: PaginationMeta
    }>('/inventory/suppliers', {
      method: 'GET',
      query,
    })

    return response
  }

  const createSupplier = async (data: SupplierUpsertInput) => {
    const response = await api<{
      success: boolean
      supplier: Supplier
    }>('/inventory/suppliers', {
      method: 'POST',
      body: data,
    })

    return response
  }

  const updateSupplier = async (id: string, data: SupplierUpsertInput) => {
    const response = await api<{
      success: boolean
      supplier: Supplier
    }>(`/inventory/suppliers/${id}`, {
      method: 'PATCH',
      body: data,
    })

    return response
  }

  const deactivateSupplier = async (id: string) => {
    const response = await api<{ success: boolean }>(`/inventory/suppliers/${id}/deactivate`, {
      method: 'PATCH',
    })

    return response
  }

  return {
    getSuppliers,
    createSupplier,
    updateSupplier,
    deactivateSupplier,
  }
}
