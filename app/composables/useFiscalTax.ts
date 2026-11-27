export type FiscalAffectationType = {
  id: number
  code: string
  name: string
  description?: string | null
  isActive: boolean
}

export type FiscalTaxPreviewLine = {
  subtotalAmount: number
  taxAmount: number
  totalAmount: number
  taxAffectationCode?: string | null
  taxTreatmentSnapshot: Record<string, unknown>
}

export type FiscalTaxPreview = {
  subtotalAmount: number
  discountAmount: number
  taxAmount: number
  totalAmount: number
  lines: FiscalTaxPreviewLine[]
}

export const useFiscalTax = () => {
  const { api } = useApi()
  const getFiscalTaxConfiguration = async () => await api<{
    success: boolean
    affectationTypes: FiscalAffectationType[]
  }>('/fiscal-tax', { method: 'GET' })
  const previewTax = async (body: {
    invoiceSeriesId: string
    issueDate?: string | null
    pricesIncludeTax: boolean
    lines: Array<{ lineType: string; inventoryItemId?: string | null; affectationTypeId?: string | null; quantity: number; unitPriceAmount: number; discountAmount: number }>
  }) => await api<{ success: boolean; preview: FiscalTaxPreview }>('/fiscal-tax/preview', { method: 'POST', body })
  return { getFiscalTaxConfiguration, previewTax }
}
