export type InvoiceSeriesItem = {
  id: string
  fiscalEmitterId: string
  documentType: string
  series: string
  nextCorrelative: number
  isActive: boolean
  fiscalEmitter?: {
    legalName: string
    documentNumber: string
    status: string
    emissionProfile: 'cpe_third_category' | 'ticket_only'
    sunatConfigurationStatus: string
    defaultAffectationTypeId: string | null
  }
}

export type InvoiceSeriesEmitter = {
  id: string
  legalName: string
  documentNumber: string
  emissionProfile: 'cpe_third_category' | 'ticket_only'
  status: 'active'
  defaultAffectationTypeId: string | null
}

const normalizeAffectationTypeId = (value: string | number | null | undefined) =>
  value == null ? null : String(value)

const normalizeInvoiceSeries = (item: InvoiceSeriesItem): InvoiceSeriesItem => ({
  ...item,
  fiscalEmitter: item.fiscalEmitter
    ? {
        ...item.fiscalEmitter,
        defaultAffectationTypeId: normalizeAffectationTypeId(
          item.fiscalEmitter.defaultAffectationTypeId,
        ),
      }
    : undefined,
})

export const useInvoiceSeries = () => {
  const { api } = useApi()
  const { convertKeysToCamelCase } = useCaseConvert()

  const getCurrentActiveInvoiceSeries = async (documentType = 'internal_ticket') => {
    const response = await api<{
      success: boolean
      invoiceSeries: InvoiceSeriesItem | null
    }>(`/invoice-series/current-active`, {
      method: 'GET',
      query: { documentType },
    })

    return {
      ...response,
      invoiceSeries: response.invoiceSeries
        ? normalizeInvoiceSeries(response.invoiceSeries)
        : null,
    }
  }

  const getInvoiceSeries = async (fiscalEmitterId?: string) => {
    const response = await api<{
      success: boolean
      invoiceSeries: InvoiceSeriesItem[]
    }>(`/invoice-series`, {
      method: 'GET',
      query: fiscalEmitterId ? { fiscalEmitterId } : undefined,
    })

    return {
      ...response,
      invoiceSeries: response.success
        ? (convertKeysToCamelCase(response.invoiceSeries) as InvoiceSeriesItem[]).map(normalizeInvoiceSeries)
        : [],
    }
  }

  const getInvoiceSeriesEmitters = async () => {
    const response = await api<{
      success: boolean
      fiscalEmitters: InvoiceSeriesEmitter[]
    }>('/invoice-series/emitters', {
      method: 'GET',
    })

    return {
      ...response,
      fiscalEmitters: response.success
        ? (convertKeysToCamelCase(response.fiscalEmitters) as InvoiceSeriesEmitter[]).map((emitter) => ({
            ...emitter,
            defaultAffectationTypeId: normalizeAffectationTypeId(emitter.defaultAffectationTypeId),
          }))
        : [],
    }
  }

  const createInvoiceSeries = async (data: {
    fiscalEmitterId: string
    documentType: string
    series: string | null
    nextCorrelative?: number
  }) => {
    const response = await api<{ success: boolean }>(`/invoice-series`, {
      method: 'POST',
      body: data,
    })

    return response
  }

  const updateInvoiceSeries = async (
    invoiceSeriesId: string,
    data: {
      documentType: string
      series: string | null
      nextCorrelative?: number
      isActive?: boolean
    },
  ) => {
    const response = await api<{ success: boolean }>(`/invoice-series/${invoiceSeriesId}`, {
      method: 'PATCH',
      body: data,
    })

    return response
  }

  const deleteInvoiceSeries = async (invoiceSeriesId: string) => {
    const response = await api<{ success: boolean }>(`/invoice-series/${invoiceSeriesId}`, {
      method: 'DELETE',
    })

    return response
  }

  return {
    getCurrentActiveInvoiceSeries,
    getInvoiceSeries,
    getInvoiceSeriesEmitters,
    createInvoiceSeries,
    updateInvoiceSeries,
    deleteInvoiceSeries,
  }
}
