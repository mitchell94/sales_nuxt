import type { Branch } from '~/types/branch'

export const useBranches = () => {
  const { api } = useApi()

  const listBranches = async () =>
    (await api<{ success: boolean; branches: Branch[] }>('/branches', { method: 'GET' })).branches

  const createBranch = async (body: { name: string; code: string; cashMode: Branch['cashMode']; address?: string }) =>
    await api('/branches', { method: 'POST', body })

  const updateBranch = async (id: string, body: Partial<Pick<Branch, 'name' | 'cashMode' | 'address' | 'phone' | 'email' | 'isActive'>>) =>
    await api(`/branches/${id}`, { method: 'PATCH', body })

  const createWarehouse = async (branchId: string, body: { name: string; code: string }) =>
    await api(`/branches/${branchId}/warehouses`, { method: 'POST', body })

  const listSellers = async (branchId: string) =>
    (await api<{ success: boolean; sellers: import('~/types/branch').BranchSeller[] }>(`/branches/${branchId}/sellers`, { method: 'GET' })).sellers

  const createSeller = async (branchId: string, body: { firstName: string; lastName: string; documentNumber: string; username: string; email: string; phone?: string }) =>
    await api<{ success: boolean; seller: { activationUrl: string; emailDelivery: { sent?: boolean; mode?: string } } }>(`/branches/${branchId}/sellers`, { method: 'POST', body })

  return { listBranches, createBranch, updateBranch, createWarehouse, listSellers, createSeller }
}
