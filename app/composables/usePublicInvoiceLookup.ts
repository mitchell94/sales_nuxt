import type { BusinessProfile } from '~/types/business'

type PublicInvoicePdfItem = {
  concept: string
  quantity: number
  unitPrice: number
  subtotalAmount?: number
  lineTotal: number
  taxAmount?: number
  taxAffectationCode?: string | null
}

export type PublicInvoicePdfPayload = {
  billingRecipientName: string | null
  billingRecipientDocumentNumber: string | null
  recipientName: string
  recipientDocumentNumber: string | null
  documentType: string | null
  documentKind: string | null
  code: string
  dateLabel: string
  subtotalAmount: number
  taxAmount: number
  totalAmount: number
  fiscalEmitter: null | { legalName: string; documentNumber: string; fiscalAddress: { addressLine1?: string | null } | null }
  paymentDescription: string | null
  invoiceItems: PublicInvoicePdfItem[]
  xmlAvailable: boolean
  cdrAvailable: boolean
  adjustmentStatus: string
}

export type PublicInvoiceLookupResult = {
  success: boolean
  token: string
  business: BusinessProfile
  invoice: PublicInvoicePdfPayload
}

const parseDispositionFilename = (value: string | null) => {
  if (!value) return null

  const utf8Match = value.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1])
  }

  const simpleMatch = value.match(/filename="?([^"]+)"?/i)
  return simpleMatch?.[1] || null
}

const triggerBlobDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

export const usePublicInvoiceLookup = () => {
  const { api, apiResponse } = useApi()

  const lookupInvoice = async (
    businessSlug: string,
    body: {
      documentNumber: string
      invoiceNumber: string
      issueDate?: string
      totalAmount?: string
    },
  ) => {
    return await api<PublicInvoiceLookupResult>(
      `/public/${encodeURIComponent(businessSlug)}/invoice-lookup`,
      {
        method: 'POST',
        auth: false,
        retryOn401: false,
        redirectOnAuthFailure: false,
        body,
      },
    )
  }

  const downloadElectronicDocument = async (
    businessSlug: string,
    token: string,
    document: 'xml' | 'cdr',
    fallbackInvoiceNumber: string,
  ) => {
    const response = await apiResponse(
      `/public/${encodeURIComponent(businessSlug)}/invoice-lookups/${encodeURIComponent(token)}/documents/${document}`,
      {
        method: 'GET',
        auth: false,
        retryOn401: false,
        redirectOnAuthFailure: false,
      },
    )

    if (!response.ok) {
      throw new Error('No se pudo descargar el documento electrónico')
    }

    const extension = document === 'xml' ? 'xml' : 'zip'
    const filename =
      parseDispositionFilename(response.headers.get('content-disposition')) ||
      `${document}-${fallbackInvoiceNumber}.${extension}`

    triggerBlobDownload(await response.blob(), filename)
  }

  return {
    downloadElectronicDocument,
    lookupInvoice,
  }
}
