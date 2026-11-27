export type InventoryItem = {
  id: string
  businessId: string
  name: string
  description: string | null
  unit: string | null
  salePrice: number | null
  sku: string | null
  isActive: boolean
  minStock: number | null
  alertDaysBeforeExpiration: number | null
  trackByLot: boolean
  defaultAffectationTypeId: string | null
  totalInitial?: number
  totalAvailable?: number
  activeLotCount?: number
  nextExpirationDate?: string | null
  isLowStock?: boolean
  expiringLotCount?: number
}

export type InventoryItemPresentation = {
  id: string
  businessId: string
  inventoryItemId: string
  name: string
  conversionFactor: number
  isActive: boolean
  notes: string | null
}

export type InventoryItemPresentationUpsertInput = {
  name: string
  conversionFactor: number
  notes?: string | null
  isActive?: boolean
}

export type InventoryItemUpsertInput = {
  name: string
  description?: string | null
  unit?: string | null
  salePrice: number | null
  sku?: string | null
  minStock?: number | null
  alertDaysBeforeExpiration?: number | null
  trackByLot?: boolean
  isActive?: boolean
  defaultAffectationTypeId?: string | null
}

export type InventoryItemListQuery = {
  search?: string | null
  isActive?: string | null
  lowStockOnly?: string | null
  expiringWithinDays?: string | null
  page?: string | null
  limit?: string | null
}

export type InventoryLot = {
  id: string
  businessId: string
  inventoryItemId: string
  warehouseId?: string
  lotNumber: string
  expirationDate: string | null
  quantityInitial: number
  quantityAvailable: number
  costPerUnit: string | null
  receivedAt: string | null
  status: string | null
  notes: string | null
  daysUntilExpiration: number | null
  inventoryItem: {
    id: string
    name: string
    sku: string | null
    unit: string | null
  }
}

export type InventoryItemDetail = InventoryItem & {
  lots: InventoryLot[]
  movements: InventoryMovement[]
}

export type InventoryItemHistoryQuery = {
  page?: string
  limit?: string
}

export type InventoryLotListQuery = {
  warehouseId?: string
  inventoryItemId?: string | null
  status?: string | null
  onlyAvailable?: string | null
  expiringWithinDays?: string | null
  page?: string | null
  limit?: string | null
}

export type InventoryMovement = {
  id: string
  businessId: string
  inventoryLotId: string
  performedByUserId: string
  type: string
  movementDate: string
  referenceType: string | null
  referenceId: string | null
  quantity: number
  reason: string | null
  notes: string | null
  reversalOfId: string | null
  inventoryLot: {
    id: string
    lotNumber: string
    inventoryItem: {
      id: string
      name: string
      sku: string | null
      unit: string | null
    } | null
  } | null
  performedBy: {
    id: string
    username: string
    fullName: string
  } | null
}

export type InventoryMovementListQuery = {
  inventoryLotId?: string | null
  inventoryItemId?: string | null
  type?: string | null
  referenceType?: string | null
  dateFrom?: string | null
  dateTo?: string | null
  page?: string | null
  limit?: string | null
}

export type InventoryEntryInput = {
  warehouseId?: string
  inventoryItemId: string
  lotNumber: string
  movementDate: string
  quantity: number
  expirationDate?: string | null
  receivedAt?: string | null
  costPerUnit?: number | string | null
  type: string
  referenceType?: string | null
  referenceId?: string | null
  reason?: string | null
  notes?: string | null
}

export type InventoryOutputInput = {
  inventoryLotId: string
  type: string
  movementDate: string
  quantity: number
  referenceType?: string | null
  referenceId?: string | null
  reason?: string | null
  notes?: string | null
}

export type Supplier = {
  id: string
  businessId: string
  name: string
  documentNumber: string | null
  contactName: string | null
  phone: string | null
  email: string | null
  address: string | null
  isActive: boolean
}

export type SupplierUpsertInput = {
  name: string
  documentNumber?: string | null
  contactName?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  isActive?: boolean
}

export type SupplierListQuery = {
  search?: string | null
  isActive?: string | null
  page?: string | null
  limit?: string | null
}

export type PurchaseItemInput = {
  inventoryItemId: string
  purchasePresentationId?: string | null
  lotNumber: string
  expirationDate?: string | null
  quantity: number
  purchaseQuantity?: number | null
  costPerUnit?: number | string | null
  purchaseUnitCost?: number | string | null
  notes?: string | null
}

export type PurchaseDraftItem = {
  inventoryItemId: string
  purchasePresentationId: string
  lotNumber: string
  expirationDate: string
  quantity: number
  costPerUnit: number | null
  purchaseQuantity: number
  purchaseUnitCost: number | null
  notes: string
}

export type PurchaseInput = {
  warehouseId?: string
  supplierId: string
  documentType?: string | null
  documentNumber?: string | null
  purchaseDate: string
  receivedAt?: string | null
  status: 'draft' | 'received'
  notes?: string | null
  items: PurchaseItemInput[]
}

export type PurchaseListQuery = {
  supplierId?: string | null
  status?: string | null
  documentNumber?: string | null
  dateFrom?: string | null
  dateTo?: string | null
  page?: string | null
  limit?: string | null
}

export type PurchaseItem = {
  id: string
  inventoryItemId: string
  inventoryLotId: string | null
  purchasePresentationId?: string | null
  purchasePresentationName?: string | null
  lotNumber: string
  expirationDate: string | null
  quantity: number
  purchaseQuantity?: number | null
  conversionFactor?: number | null
  inventoryQuantity?: number | null
  costPerUnit: string | null
  purchaseUnitCost?: string | null
  inventoryUnitCost?: string | null
  notes: string | null
  inventoryItem: {
    id: string
    name: string
    sku: string | null
    unit: string | null
  }
}

export type Purchase = {
  warehouseId?: string
  id: string
  businessId: string
  supplierId: string
  performedByUserId: string
  documentType: string | null
  documentNumber: string | null
  purchaseDate: string
  receivedAt: string | null
  status: string
  notes: string | null
  itemsCount: number
  totalQuantity: number
  supplier: {
    id: string
    name: string
    documentNumber: string | null
  }
  performedBy: {
    id: string
    username: string
  }
  purchaseItems: PurchaseItem[]
}
