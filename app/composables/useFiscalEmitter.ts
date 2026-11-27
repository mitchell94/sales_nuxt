export type FiscalEmitter = {
  id: string
  legalSubjectType: 'natural_person' | 'natural_person_without_business' | 'company' | 'eirl' | 'other'
  emissionProfile: 'cpe_third_category' | 'ticket_only'
  emissionChannel: 'cpe_sunat_direct' | 'none'
  identityDocumentType: 'ruc' | 'dni' | 'other'
  status: 'draft' | 'pending_validation' | 'active' | 'suspended' | 'archived'
  legalName: string
  tradeName: string | null
  documentNumber: string
  sunatStatus: string | null
  sunatCondition: string | null
  countryCode: string | null
  ubigeo: string | null
  department: string | null
  province: string | null
  district: string | null
  addressLine1: string | null
  urbanization: string | null
  addressTypeCode: string | null
  notes: string | null
  defaultAffectationTypeId: string | null
}

export type FiscalEmitterPayload = Omit<FiscalEmitter, 'id'>

export const useFiscalEmitter = () => {
  const { api } = useApi()

  const getFiscalEmitters = async () =>
    await api<{ success: boolean; fiscalEmitters: FiscalEmitter[] }>('/fiscal-emitters', { method: 'GET' })

  const createFiscalEmitter = async (body: FiscalEmitterPayload) =>
    await api<{ success: boolean; fiscalEmitter: FiscalEmitter }>('/fiscal-emitters', { method: 'POST', body })

  const updateFiscalEmitter = async (id: string, body: FiscalEmitterPayload) =>
    await api<{ success: boolean; fiscalEmitter: FiscalEmitter }>(`/fiscal-emitters/${id}`, { method: 'PATCH', body })

  const archiveFiscalEmitter = async (id: string) =>
    await api<{ success: boolean }>(`/fiscal-emitters/${id}`, { method: 'DELETE' })

  return { archiveFiscalEmitter, createFiscalEmitter, getFiscalEmitters, updateFiscalEmitter }
}
