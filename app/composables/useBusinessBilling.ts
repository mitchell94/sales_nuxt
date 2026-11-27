export type BusinessBillingSettings = {
  fiscalEmitterId: string
  emissionMode: 'simple_ticket' | 'sunat_cpe'
  sunatConfigurationStatus: string
  provider: 'none' | 'sunat_direct'
  sunatEnvironment: 'beta' | 'production'
  certificate: {
    configured: boolean
    fingerprint: string | null
    subject: string | null
    expiresAt: string | null
  }
  privateKeyConfigured: boolean
  privateKeyPassphraseConfigured: boolean
  solUserConfigured: boolean
  solPasswordConfigured: boolean
  emitter: {
    legalName: string | null
    tradeName: string | null
    documentNumber: string | null
    countryCode: string
    ubigeo: string | null
    department: string | null
    province: string | null
    district: string | null
    addressLine1: string | null
    urbanization: string | null
    addressTypeCode: string
  }
  acceptedResponsibilityAt: string | null
  acceptedResponsibilityBy: number | null
  notes: string | null
}

export type BusinessBillingSettingsPayload = {
  fiscalEmitterId?: string
  emissionMode?: 'simple_ticket' | 'sunat_cpe'
  provider?: 'none' | 'sunat_direct'
  sunatEnvironment?: 'beta' | 'production'
  acceptedResponsibility?: boolean
  notes?: string | null
  solUser?: string
  solPassword?: string
  legalName?: string | null
  tradeName?: string | null
  documentNumber?: string | null
  ubigeo?: string | null
  department?: string | null
  province?: string | null
  district?: string | null
  addressLine1?: string | null
  urbanization?: string | null
  addressTypeCode?: string | null
}

export const useBusinessBilling = () => {
  const { api } = useApi()

  const getBusinessBillingSettings = async (fiscalEmitterId?: string) => {
    return await api<{
      success: boolean
      settings: BusinessBillingSettings
    }>('/business-billing', {
      method: 'GET',
      query: fiscalEmitterId ? { fiscalEmitterId } : undefined,
    })
  }

  const updateBusinessBillingSettings = async (body: BusinessBillingSettingsPayload) => {
    return await api<{
      success: boolean
      settings: BusinessBillingSettings
    }>('/business-billing', {
      method: 'PATCH',
      body,
    })
  }

  const uploadBusinessBillingCertificate = async (file: File, password: string, fiscalEmitterId?: string) => {
    const formData = new FormData()
    formData.append('certificate', file)
    formData.append('password', password)
    if (fiscalEmitterId) formData.append('fiscalEmitterId', fiscalEmitterId)

    return await api<{
      success: boolean
      settings: BusinessBillingSettings
    }>('/business-billing/certificate', {
      method: 'PUT',
      body: formData,
    })
  }

  return {
    getBusinessBillingSettings,
    uploadBusinessBillingCertificate,
    updateBusinessBillingSettings,
  }
}
