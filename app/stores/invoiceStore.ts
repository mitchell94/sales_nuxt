import type { PaymentMethod } from '~/types/cash'
import type { InvoiceAdjustment } from '~/composables/useInvoice'

export type BillingInvoiceUI = {
  id: string
  status: string | null
  cancellationReason: string | null
  code: string
  documentKind: string | null
  dateLabel: string
  subtotalAmount: number
  taxAmount: number
  totalAmount: number
  fiscalEmitterSnapshot: null | { legalName: string; documentNumber: string; fiscalAddress?: { addressLine1?: string | null } | null }
  paymentDescription: string | null
  customerDocumentType?: string | null
  customerDocumentNumber?: string | null
  customerLegalName?: string | null
  customerEmail?: string | null
  adjustmentStatus: string
  adjustments: InvoiceAdjustment[]
  replacementOfInvoiceId: string | null
  replacementOfInvoice: null | {
    id: string
    documentNumber: string
    electronicStatus: string
  }
  replacementInvoice: null | {
    id: string
    documentNumber: string
    electronicStatus: string
  }
  invoiceItems: {
    id: string
    concept: string
    quantity: number
    unitPrice: number
    subtotalAmount: number
    taxAmount: number
    taxAffectationCode: string | null
    lineTotal: number
  }[]
  payments: {
    id: string
    amount: number
    method: PaymentMethod
    createdAt: string
    isReferenced?: boolean
  }[]
}

export const useInvoiceStore = defineStore('invoice', () => {
  const isOpen = ref<boolean>(false)
  const invoice = ref<BillingInvoiceUI | null>(null)
  const refreshKey = ref<number>(1)

  const openModal = (value: BillingInvoiceUI | null): void => {
    invoice.value = value
    isOpen.value = true
  }

  const closeModal = () => {
    invoice.value = null
    isOpen.value = false
  }

  const refresh = (): void => {
    refreshKey.value++
  }

  return { isOpen, invoice, refreshKey, openModal, closeModal, refresh }
})
