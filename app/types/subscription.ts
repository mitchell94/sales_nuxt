export type SubscriptionTaxRuleSnapshot = {
  code: string
  name: string
  classification: string
  taxAffectationCode: string
  rate: number
  legalBasis: string
  validFrom: string
  validTo: string | null
  approvalReference: string
  approvedBy: string
  approvedAt: string
}

export type SubscriptionInvoiceItem = {
  id: string
  series: string | null
  correlative: number | null
  invoiceNumber: string
  customerDocumentNumber: string | null
  customerLegalName: string | null
  electronicStatus: string
  submittedAt: string | null
  acceptedAt: string | null
  rejectedAt: string | null
  subtotalAmount: number
  discountAmount: number
  taxAmount: number
  taxRuleSnapshot: SubscriptionTaxRuleSnapshot | null
  totalAmount: number
  currency: string
  status: string
  periodStart: string
  periodEnd: string
  dueDate: string
  issueDate: string
  paidAt: string | null
  hasXml: boolean
  hasCdr: boolean
  sunatResponseCode: string | null
  sunatDescription: string | null
  sunatNotes: string[]
  adjustments: SubscriptionInvoiceAdjustmentItem[]
  items: Array<{
    id: string
    type: string | null
    description: string
    quantity: number
    unitPrice: number
    amount: number
  }>
}

export type SubscriptionInvoiceAdjustmentItem = {
  id: string
  documentType: string
  documentNumber: string
  reasonCode: string
  reason: string
  electronicStatus: string
  submittedAt: string | null
  acceptedAt: string | null
  rejectedAt: string | null
  subtotalAmount: number
  taxAmount: number
  totalAmount: number
  currency: string
  taxRuleSnapshot: SubscriptionTaxRuleSnapshot | null
  issueDate: string
  hasXml: boolean
  hasCdr: boolean
}

export type SubscriptionPaymentAttemptItem = {
  id: string
  provider: string
  paymentMethodType: string | null
  flowType: string | null
  providerReference: string | null
  externalCode: string | null
  orderNumber: string | null
  checkoutUrl: string | null
  culqiOrder: CulqiOrderPaymentDetails | null
  amount: number
  currency: string
  status: string
  requestedAt: string
  expiresAt: string | null
  confirmedAt: string | null
  failedAt: string | null
  failureReason: string | null
}

export type CulqiOrderPaymentDetails = {
  id: string
  orderNumber: string | null
  paymentCode: string | null
  state: string | null
  urlPe: string | null
  qr: string | null
  cuotealo: string | null
}

export type SubscriptionAccess = {
  state: 'active' | 'expiring' | 'expired'
  shouldShowWarningModal: boolean
  daysUntilDue: number | null
  nextBillingDate: string | null
  subscriptionStatus: string | null
  warningTitle: string | null
  warningMessage: string | null
}

export type SubscriptionEntitlement = {
  code: string
  name?: string
  description?: string | null
  enabled: boolean
  source: 'plan' | 'tenant_override'
  limits: unknown | null
  planEnabled?: boolean
  planLimits?: unknown | null
  reason?: string | null
  expiresAt?: string | null
}

export type UserCapacity = {
  active: number
  limit: number | null
  available: number | null
}

export type SubscriptionResponse = {
  success: boolean
  issuer: null | {
    legalName: string | null
    tradeName: string | null
    documentNumber: string | null
    email: string | null
    phone: string | null
  }
  tenant: {
    id: string
    name: string
    legalName: string | null
    slug: string
    status: string
    email: string
    phone: string | null
  }
  access: SubscriptionAccess
  entitlements: SubscriptionEntitlement[]
  userCapacity?: UserCapacity | null
  subscription: null | {
    id: string
    status: string
    startDate: string
    trialEndAt: string | null
    currentPeriodStart: string
    currentPeriodEnd: string
    nextBillingDate: string
    nextChargeAttemptAt: string | null
    lastPaymentAttemptAt: string | null
    paymentProvider: string
    cancelAtPeriodEnd: boolean
    plan: {
      id: string
      code: string
      name: string
      price: number
      currency: string
      billingInterval: string
      collectionMode: 'free' | 'culqi_order'
      maxUsers: number | null
    }
    paymentAction: {
      hasOpenAttempt: boolean
      provider: string | null
      paymentMethodType: string | null
      flowType: string | null
      providerReference: string | null
      orderNumber: string | null
      amount: number | null
      currency: string | null
      checkoutUrl: string | null
      culqiOrder: CulqiOrderPaymentDetails | null
      canRetry: boolean
      paymentAttemptId: string | null
      expiresAt: string | null
    }
    invoices: SubscriptionInvoiceItem[]
    paymentAttempts: SubscriptionPaymentAttemptItem[]
  }
}
