export const BILLING_DOCUMENT_TYPE_VALUES = {
  internalTicket: 'internal_ticket',
  electronicInvoice: '01',
  electronicReceipt: '03',
} as const

export type BillingDocumentType =
  (typeof BILLING_DOCUMENT_TYPE_VALUES)[keyof typeof BILLING_DOCUMENT_TYPE_VALUES]

export const BILLING_DOCUMENT_TYPE_LABELS: Record<BillingDocumentType, string> = {
  internal_ticket: 'Ticket interno',
  '01': 'Factura electrónica',
  '03': 'Boleta electrónica',
}

export const BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES = {
  noDocument: '0',
  dni: '1',
  foreignerCard: '4',
  ruc: '6',
  passport: '7',
} as const

export type BillingRecipientDocumentType =
  (typeof BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES)[keyof typeof BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES]

export const BILLING_RECIPIENT_DOCUMENT_OPTIONS: {
  value: BillingRecipientDocumentType
  label: string
}[] = [
  { value: BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.dni, label: 'DNI' },
  { value: BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.ruc, label: 'RUC' },
  { value: BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.foreignerCard, label: 'Carné de extranjería' },
  { value: BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.passport, label: 'Pasaporte' },
]
