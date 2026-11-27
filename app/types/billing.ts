import type { BillingDocumentType, BillingRecipientDocumentType } from '~/constants/billing'

export type InvoiceDocumentType = BillingDocumentType
export type { BillingRecipientDocumentType }

export type BillingRequestLikeError = {
  data?: {
    message?: string
    code?: string
  }
  response?: {
    status?: number
    _data?: {
      message?: string
      code?: string
    }
  }
}

