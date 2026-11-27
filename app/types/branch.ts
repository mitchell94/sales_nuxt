export interface BranchWarehouse {
  id: string
  branchId: string
  name: string
  code: string
  isActive: boolean
}

export interface BranchSeller {
  id: string
  userId: string
  firstName?: string
  lastName?: string
  email?: string | null
  phone?: string | null
  documentNumber?: string
  role: string
  isActive: boolean
}

export interface Branch {
  id: string
  name: string
  code: string
  address: string | null
  phone: string | null
  email: string | null
  cashMode: 'shared' | 'per_seller'
  isActive: boolean
  warehouses: BranchWarehouse[]
  users: { id: string; userId: string; role: string }[]
}
