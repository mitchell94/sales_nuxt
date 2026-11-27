import type { PaymentMethod } from '~/types/cash'
import type { InvoiceDocumentType } from '~/types/billing'

export type ChargeItemInput = {
  lineType: ChargeLineType
  inventoryItemId?: string | null
  inventoryLotId?: string | null
  inventoryPresentationId?: string | null
  affectationTypeId?: string | null
  concept?: string | null
  unit?: string | null
  quantity: number
  unitPriceAmount?: number
  description?: string | null
  discountAmount?: number
}

export type ChargeLineType =
  | 'inventory_product'
  | 'additional'
  | 'other'

export type ChargePaymentInput = {
  method: PaymentMethod
  amount: number
  date?: string | null
}

export type ChargeLineUI = {
  lineType: ChargeLineType
  inventoryItemId?: string
  inventoryLotId?: string
  inventoryPresentationId?: string
  concept?: string
  unit?: string
  quantity: number
  unitPriceAmount: number
  discountAmount: number
  affectationTypeId?: string | null
}

export type ChargePaymentUI = {
  method: PaymentMethod
  amount: number
}

export type CreateChargeInput = {
  branchId: string
  warehouseId: string
  chargeDate: string
  description?: string | null
  invoiceSeriesId?: string | null
  documentType: InvoiceDocumentType
  billingRecipientDocumentType?: string | null
  billingRecipientDocumentNumber?: string | null
  billingRecipientLegalName?: string | null
  billingRecipientEmail?: string | null
  items: ChargeItemInput[]
  payments: ChargePaymentInput[]
  pricesIncludeTax?: boolean
}

export type CreatedCharge = {
  id: string
  chargeDate: string
  status: string
  totalAmount: number
  invoice: {
    id: string
    documentNumber: string
    documentKind: string
    series: string
    correlative: number
    totalAmount: number
  }
}
