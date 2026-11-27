import { BILLING_DOCUMENT_TYPE_VALUES, BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES } from '~/constants/billing'
import type { Ref } from 'vue'
import type { BillingRecipientDocumentType, InvoiceDocumentType } from '~/types/billing'

export const useInvoiceBillingRecipient = (
  selectedDocumentType: Ref<InvoiceDocumentType>,
) => {
  const { success, error, warning } = useToast()
  const { getRequestErrorMessage } = useRequestFeedback()
  const { getTaxpayerByRuc } = useTaxpayer()
  const billingRecipient = reactive<{ documentType: BillingRecipientDocumentType; documentNumber: string; legalName: string; email: string }>({
    documentType: BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.dni,
    documentNumber: '',
    legalName: '',
    email: '',
  })
  const rucLookupLoading = ref(false)
  const isElectronicDocument = computed(() => selectedDocumentType.value !== BILLING_DOCUMENT_TYPE_VALUES.internalTicket)
  const isInvoiceDocument = computed(() => selectedDocumentType.value === BILLING_DOCUMENT_TYPE_VALUES.electronicInvoice)
  const billingRecipientTitle = computed(() => isInvoiceDocument.value ? 'Receptor de factura' : 'Receptor de boleta')
  const normalizeDigits = (value: string) => String(value || '').replace(/\D/g, '')
  const resetBillingRecipient = () => {
    billingRecipient.documentType = isInvoiceDocument.value
      ? BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.ruc
      : BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.dni
    billingRecipient.documentNumber = ''
    billingRecipient.legalName = ''
    billingRecipient.email = ''
  }
  const lookupBillingRecipientRuc = async () => {
    const ruc = normalizeDigits(billingRecipient.documentNumber)
    if (billingRecipient.documentType !== BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.ruc) return void warning('Selecciona RUC como tipo de documento')
    if (!/^\d{11}$/.test(ruc)) return void warning('Ingresa un RUC válido de 11 dígitos')
    rucLookupLoading.value = true
    try {
      const taxpayer = await getTaxpayerByRuc(ruc)
      billingRecipient.documentType = BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.ruc
      billingRecipient.documentNumber = taxpayer.ruc
      billingRecipient.legalName = taxpayer.legalName
      success('Datos del RUC cargados')
    } catch (caughtError: any) {
      const status = caughtError?.response?.status
      error(status === 404 ? 'No se encontró información para este RUC' : getRequestErrorMessage(caughtError, 'No se pudo consultar el RUC'))
    } finally {
      rucLookupLoading.value = false
    }
  }
  const billingRecipientDocumentTypeValidationMessage = computed(() => {
    if (!isElectronicDocument.value) return ''
    return isInvoiceDocument.value && billingRecipient.documentType !== BILLING_RECIPIENT_DOCUMENT_TYPE_VALUES.ruc
      ? 'La factura debe emitirse a un RUC.'
      : ''
  })
  const billingRecipientDocumentNumberValidationMessage = computed(() => {
    if (!isElectronicDocument.value) return ''
    const documentNumber = normalizeDigits(billingRecipient.documentNumber)
    if (isInvoiceDocument.value) {
      if (billingRecipientDocumentTypeValidationMessage.value) return ''
      return /^\d{11}$/.test(documentNumber) ? '' : 'Ingresa un RUC válido de 11 dígitos.'
    }
    return !documentNumber
      ? 'Ingresa el documento del cliente.'
      : ''
  })
  const billingRecipientLegalNameValidationMessage = computed(() => {
    if (!isElectronicDocument.value) return ''
    const documentNumber = normalizeDigits(billingRecipient.documentNumber)
    const legalName = billingRecipient.legalName.trim()
    if (isInvoiceDocument.value) {
      if (billingRecipientDocumentTypeValidationMessage.value || billingRecipientDocumentNumberValidationMessage.value) return ''
      return legalName ? '' : 'Ingresa la razón social del receptor.'
    }
    return documentNumber && !legalName ? 'Ingresa el nombre o razón social del receptor.' : ''
  })
  const billingRecipientValidationMessage = computed(() =>
    billingRecipientDocumentTypeValidationMessage.value
    || billingRecipientDocumentNumberValidationMessage.value
    || billingRecipientLegalNameValidationMessage.value
    || '',
  )
  const hasValidBillingRecipient = computed(() => !billingRecipientValidationMessage.value)
  return {
    billingRecipient,
    billingRecipientDocumentNumberValidationMessage,
    billingRecipientDocumentTypeValidationMessage,
    billingRecipientLegalNameValidationMessage,
    billingRecipientTitle,
    billingRecipientValidationMessage,
    hasValidBillingRecipient,
    isElectronicDocument,
    lookupBillingRecipientRuc,
    normalizeDigits,
    rucLookupLoading,
    resetBillingRecipient,
  }
}
