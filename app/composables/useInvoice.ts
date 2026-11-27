import type { PaginationMeta } from '~/types/pagination'
import type { PaymentMethod } from '~/types/cash'

export type InvoiceListItem = {
  id: string
  fiscalEmitterId: string
  date: string
  issueDate: string
  totalAmount: number
  subtotalAmount: number
  discountAmount: number
  taxAmount: number
  fiscalEmitterSnapshot: null | { legalName: string; documentNumber: string; fiscalAddress?: { addressLine1?: string | null } | null }
  status: string | null
  documentKind: string
  sunatDocumentType: string | null
  series: string | null
  documentNumber: string | null
  electronicStatus: string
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
  xmlStoragePath: string | null
  cdrStoragePath: string | null
  cancellationReason: string | null
  correlative: number | null
  fiscalDeliveryOutbox: null | {
    id: string
    invoiceId: string
    status: string
    attempts: number
    nextAttemptAt: string | null
    lastErrorCode: string | null
    lastError: string | null
    deliveredAt: string | null
  }
  paymentDescription: string | null
  customerDocumentType: string | null
  customerDocumentNumber: string | null
  customerLegalName: string | null
  customerEmail: string | null
  invoiceSeries: {
    id: string
    documentType: string
    series: string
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

export const useInvoice = () => {
  const { api, apiResponse } = useApi()

  const getInvoices = async (data: {
    date: string
    searchParam: string
    status: 'all' | 'active' | 'cancelled'
    page?: string
    limit?: string
  }) => {
    const response = await api<{
      success: boolean
      invoices: InvoiceListItem[]
      pagination?: PaginationMeta
    }>(`/invoices`, {
      method: 'GET',
      query: data,
    })

    return response
  }

  const cancelInvoice = async (invoiceId: string, data: { cancellationReason: string }) => {
    const response = await api<{ success: boolean }>(`/invoices/${invoiceId}`, {
      method: 'DELETE',
      body: data,
    })

    return response
  }

  const createInvoiceAdjustment = async (
    invoiceId: string,
    data: {
      type: 'credit_note' | 'void_request'
      invoiceSeriesId: string
      reasonCode?: string
      reason: string
      financialEffect: 'reverse_payment' | 'none'
      notDeliveredConfirmation?: boolean
    },
    options: { idempotencyKey?: string | null } = {},
  ) => api<{ success: boolean; adjustment: InvoiceAdjustment }>(
    `/invoices/${invoiceId}/adjustments`,
    { method: 'POST', body: data, idempotencyKey: options.idempotencyKey },
  )

  const createInvoiceReplacement = async (
    invoiceId: string,
    options: { idempotencyKey?: string | null } = {},
  ) => api<{
    success: boolean
    invoice: {
      id: string
      replacementOfInvoiceId: string
      documentNumber: string
      electronicStatus: string
    }
  }>(`/invoices/${invoiceId}/replacement`, {
    method: 'POST',
    idempotencyKey: options.idempotencyKey,
  })

  const syncElectronicStatus = async (invoiceId: string) => api<{
    success: boolean
    invoice: { id: string; documentNumber: string | null; electronicStatus: string; subtotalAmount: number; taxAmount: number; totalAmount: number }
  }>(`/invoices/${invoiceId}/electronic-status`, { method: 'GET' })

  const retryFiscalDelivery = async (invoiceId: string) => api<{
    success: boolean
    delivery: {
      id: string
      invoiceId: string
      status: string
      attempts: number
      lastError: string | null
    } | null
    invoice: {
      id: string
      externalId: string | null
      series: string | null
      correlative: number | null
      documentNumber: string | null
      electronicStatus: string
    } | null
  }>(`/invoices/${invoiceId}/fiscal-delivery/retry`, { method: 'POST' })

  const downloadElectronicDocument = async (
    invoiceId: string,
    document: 'xml' | 'cdr',
    filename: string,
  ) => {
    const response = await apiResponse(`/invoices/${invoiceId}/documents/${document}`, {
      method: 'GET',
    })

    if (!response.ok) {
      throw new Error('No se pudo descargar el documento electrónico')
    }

    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = window.document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const downloadAdjustmentDocument = async (
    adjustmentType: 'credit_note' | 'void_request',
    adjustmentId: string,
    document: 'xml' | 'cdr',
    filename: string,
  ) => {
    const resourceType = adjustmentType === 'credit_note' ? 'credit-note' : 'void-request'
    const response = await apiResponse(`/invoices/adjustments/${resourceType}/${adjustmentId}/documents/${document}`, { method: 'GET' })
    if (!response.ok) throw new Error('No se pudo descargar el documento del ajuste')
    const url = URL.createObjectURL(await response.blob())
    const link = window.document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  return {
    downloadAdjustmentDocument,
    downloadElectronicDocument,
    getInvoices,
    cancelInvoice,
    createInvoiceAdjustment,
    createInvoiceReplacement,
    retryFiscalDelivery,
    syncElectronicStatus,
  }
}

export type InvoiceAdjustment = {
  id: string
  originalInvoiceId: string
  invoiceSeriesId: string | null
  adjustmentType: 'credit_note' | 'void_request'
  reasonCode: string | null
  reason: string
  financialEffect: 'reverse_payment' | 'none'
  documentNumber: string | null
  electronicStatus: string
  totalAmount: number
  sunatTicket?: string | null
  xmlStoragePath?: string | null
  cdrStoragePath?: string | null
  createdAt?: string | null
}
