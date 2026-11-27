import type {
  SubscriptionAccess,
  SubscriptionInvoiceAdjustmentItem,
  SubscriptionInvoiceItem,
  SubscriptionResponse,
} from '~/types/subscription'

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

type CulqiCheckoutInstance = {
  token?: Record<string, unknown> | null
  order?: Record<string, unknown> | null
  error?: Record<string, unknown> | null
  culqi?: () => void | Promise<void>
  open: () => void
  close: () => void
}

type CulqiCheckoutConstructor = new (
  publicKey: string,
  config: {
    settings: Record<string, unknown>
    client?: Record<string, unknown>
    options?: Record<string, unknown>
    appearance?: Record<string, unknown>
  },
) => CulqiCheckoutInstance

declare global {
  interface Window {
    CulqiCheckout?: CulqiCheckoutConstructor
    Culqi3DS?: Culqi3DSInstance
  }
}

type CulqiAuthentication3DS = {
  eci: string
  xid: string
  cavv: string
  protocolVersion: string
  directoryServerTransactionId?: string
}

type Culqi3DSInstance = {
  publicKey: string
  settings: {
    charge: {
      totalAmount: number
      returnUrl: string
      currency: string
    }
    card: {
      email: string
    }
  }
  options?: Record<string, unknown>
  generateDevice: () => Promise<string | null>
  initAuthentication: (tokenId: string) => void
  reset: () => void
}

type DirectChargeResponse = {
  success: true
  status: 'confirmed' | 'requires_3ds' | 'attention_required'
  paymentMethodType: 'card' | 'yape'
  providerReference?: string | null
  message?: string | null
  subscription: SubscriptionResponse['subscription']
  access: SubscriptionAccess
}

let culqiCheckoutLoader: Promise<CulqiCheckoutConstructor> | null = null
let culqi3DSLoader: Promise<Culqi3DSInstance> | null = null

const loadCulqiCheckout = (scriptUrl: string) => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('El checkout Culqi solo esta disponible en el navegador'))
  }

  if (window.CulqiCheckout) {
    return Promise.resolve(window.CulqiCheckout)
  }

  if (culqiCheckoutLoader) {
    return culqiCheckoutLoader
  }

  culqiCheckoutLoader = new Promise<CulqiCheckoutConstructor>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${scriptUrl}"]`)

    const resolveIfReady = () => {
      if (window.CulqiCheckout) {
        resolve(window.CulqiCheckout)
        return true
      }

      return false
    }

    if (resolveIfReady()) return

    const script = existingScript || document.createElement('script')
    script.src = scriptUrl
    script.async = true
    script.onload = () => {
      if (!resolveIfReady()) {
        reject(new Error('No se pudo inicializar Culqi Checkout'))
      }
    }
    script.onerror = () => reject(new Error('No se pudo cargar Culqi Checkout'))

    if (!existingScript) {
      document.head.appendChild(script)
    }
  }).catch((loadError) => {
    culqiCheckoutLoader = null
    throw loadError
  })

  return culqiCheckoutLoader
}

const loadCulqi3DS = (scriptUrl: string) => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Culqi 3DS solo está disponible en el navegador'))
  }

  if (window.Culqi3DS) {
    return Promise.resolve(window.Culqi3DS)
  }

  if (culqi3DSLoader) {
    return culqi3DSLoader
  }

  culqi3DSLoader = new Promise<Culqi3DSInstance>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${scriptUrl}"]`)
    const resolveIfReady = () => {
      if (window.Culqi3DS) {
        resolve(window.Culqi3DS)
        return true
      }
      return false
    }

    if (resolveIfReady()) return

    const script = existingScript || document.createElement('script')
    script.src = scriptUrl
    script.async = true
    script.onload = () => {
      if (!resolveIfReady()) {
        reject(new Error('No se pudo inicializar Culqi 3DS'))
      }
    }
    script.onerror = () => reject(new Error('No se pudo cargar Culqi 3DS'))

    if (!existingScript) {
      document.head.appendChild(script)
    }
  }).catch((loadError) => {
    culqi3DSLoader = null
    throw loadError
  })

  return culqi3DSLoader
}

const readString = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim() : null

const readObject = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

const readCulqiError = (value: unknown) => {
  const object = readObject(value)
  return (
    readString(object?.user_message) ||
    readString(object?.merchant_message) ||
    'Culqi no pudo procesar los datos de pago'
  )
}

const readInstallments = (token: Record<string, unknown>) => {
  const metadata = readObject(token.metadata)
  const rawValue = token.installments ?? metadata?.installments ?? 0
  const installments = Number(rawValue)
  return Number.isInteger(installments) && installments >= 0 && installments <= 48
    ? installments
    : 0
}

const waitFor3DSAuthentication = (
  culqi3DS: Culqi3DSInstance,
  tokenId: string,
) =>
  new Promise<CulqiAuthentication3DS>((resolve, reject) => {
    let settled = false
    const timeout = window.setTimeout(() => {
      cleanup()
      reject(new Error('La autenticación 3DS excedió el tiempo permitido'))
    }, 5 * 60 * 1000)

    const cleanup = () => {
      window.clearTimeout(timeout)
      window.removeEventListener('message', handleMessage)
    }
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      const response = readObject(event.data)
      if (!response || settled) return

      const parameters = readObject(response.parameters3DS)
      if (parameters) {
        const eci = readString(parameters.eci)
        const xid = readString(parameters.xid)
        const cavv = readString(parameters.cavv)
        const protocolVersion = readString(parameters.protocolVersion)
        const directoryServerTransactionId = readString(
          parameters.directoryServerTransactionId,
        )

        if (!eci || !xid || !cavv || !protocolVersion) {
          settled = true
          cleanup()
          reject(new Error('Culqi devolvió parámetros 3DS incompletos'))
          return
        }

        settled = true
        cleanup()
        resolve({
          eci,
          xid,
          cavv,
          protocolVersion,
          ...(directoryServerTransactionId ? { directoryServerTransactionId } : {}),
        })
        return
      }

      const authenticationError = readString(response.error)
      if (authenticationError) {
        settled = true
        cleanup()
        reject(new Error(authenticationError))
      }
    }

    window.addEventListener('message', handleMessage)
    culqi3DS.initAuthentication(tokenId)
  })

const toCulqiAmount = (value?: number | null) => {
  const amount = Number(value || 0)
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : 0
}

export const useSubscription = () => {
  const { api, apiResponse } = useApi()
  const { success, error } = useToast()
  const config = useRuntimeConfig()
  const authStore = useAuthStore()
  const { getRequestErrorMessage } = useRequestFeedback()
  const { translateStatus } = useUiLabels()
  const { generateSubscriptionInvoicePdf } = useSubscriptionInvoicePdf()
  const documentGuard = useSubmitGuard()
  const pdfGuard = useSubmitGuard()

  const isLoading = ref(true)
  const isRetrying = ref(false)
  const isProcessingPayment = ref(false)
  const data = ref<SubscriptionResponse | null>(null)

  const isAdministrator = computed(() =>
    authStore.profiles.some((profile) => profile.profile === 'administrator'),
  )
  const isSubscriptionExpired = computed(() => authStore.subscriptionAccess.state === 'expired')
  const restrictedAccessMessage =
    'La suscripción de la negocio está vencida. Tu acceso a los módulos está temporalmente restringido. Comunícate con el administrador para regularizar el pago y reactivar el sistema.'

  const subscription = computed(() => data.value?.subscription || null)
  const tenant = computed(() => data.value?.tenant || null)
  const userCapacity = computed(() => data.value?.userCapacity || null)
  const entitlements = computed(() => data.value?.entitlements || [])
  const paymentAction = computed(() => subscription.value?.paymentAction || null)
  const showPaymentAction = computed(
    () =>
      isAdministrator.value &&
      !!subscription.value &&
      !!(paymentAction.value?.hasOpenAttempt || paymentAction.value?.canRetry),
  )

  const loadSubscription = async () => {
    if (!isAdministrator.value) {
      isLoading.value = false
      return
    }

    try {
      const response = await api<SubscriptionResponse>('/subscription/me', { method: 'GET' })
      data.value = response
      authStore.setSubscriptionAccess(response.access)
      authStore.setEntitlements(response.entitlements || [])
    } catch (requestError) {
      error(getRequestErrorMessage(requestError, 'No se pudo cargar la suscripción'))
    } finally {
      isLoading.value = false
    }
  }

  const openCheckout = async () => {
    if (data.value?.subscription?.plan.collectionMode === 'free') {
      error('El plan actual no requiere pago')
      return
    }

    const paymentAction = data.value?.subscription?.paymentAction
    const paymentAttemptId = paymentAction?.paymentAttemptId || null
    const culqiOrderId = paymentAction?.culqiOrder?.id || paymentAction?.providerReference || null
    const checkoutUrl =
      paymentAction?.checkoutUrl ||
      paymentAction?.culqiOrder?.urlPe ||
      paymentAction?.culqiOrder?.cuotealo ||
      null
    const publicKey = String(config.public.CULQI_PUBLIC_KEY || '').trim()
    const hasConfiguredPublicKey =
      /^pk_(test|live)_[A-Za-z0-9]+$/.test(publicKey) &&
      !/REPLACE_WITH|x{8,}/i.test(publicKey)

    if (culqiOrderId && hasConfiguredPublicKey) {
      try {
        const CulqiCheckout = await loadCulqiCheckout(
          String(config.public.CULQI_CHECKOUT_SCRIPT_URL || 'https://js.culqi.com/checkout-js'),
        )
        const amount = toCulqiAmount(paymentAction?.amount || data.value?.subscription?.plan.price || 0)
        const currency = paymentAction?.currency || data.value?.subscription?.plan.currency || 'PEN'
        const paymentMethods = {
          tarjeta: true,
          yape: currency === 'PEN' && amount <= 200_000,
          billetera: currency === 'PEN' && amount >= 600 && amount <= 50_000,
          bancaMovil: true,
          agente: true,
          cuotealo: currency === 'PEN' && amount >= 10_000,
        }
        const culqiConfig: ConstructorParameters<CulqiCheckoutConstructor>[1] = {
          settings: {
            title: String(config.public.CULQI_CHECKOUT_TITLE || 'MundoAmazon'),
            currency,
            amount,
            order: culqiOrderId,
            ...(config.public.CULQI_RSA_ID && config.public.CULQI_RSA_PUBLIC_KEY
              ? {
                  xculqirsaid: String(config.public.CULQI_RSA_ID),
                  rsapublickey: String(config.public.CULQI_RSA_PUBLIC_KEY),
                }
              : {}),
          },
          options: {
            lang: 'auto',
            installments: true,
            modal: true,
            paymentMethods,
            paymentMethodsSort: Object.entries(paymentMethods)
              .filter(([, enabled]) => enabled)
              .map(([method]) => method),
          },
        }
        if (data.value?.tenant?.email) {
          culqiConfig.client = { email: data.value.tenant.email }
        }

        const culqi = new CulqiCheckout(publicKey, culqiConfig)

        culqi.culqi = async () => {
          const token = readObject(culqi.token)
          const order = readObject(culqi.order)

          if (token) {
            const sourceId = readString(token.id)
            const attemptId = paymentAttemptId
            culqi.close()

            if (!sourceId || !attemptId) {
              error('Culqi no devolvió un token de pago válido')
              return
            }

            try {
              isProcessingPayment.value = true
              const isCard = sourceId.startsWith('tkn_')
              let culqi3DS: Culqi3DSInstance | null = null
              let deviceFingerprintId: string | null = null

              if (isCard) {
                culqi3DS = await loadCulqi3DS(
                  String(config.public.CULQI_3DS_SCRIPT_URL || 'https://3ds.culqi.com'),
                )
                culqi3DS.publicKey = publicKey
                culqi3DS.settings = {
                  charge: {
                    totalAmount: amount,
                    returnUrl: window.location.href,
                    currency,
                  },
                  card: {
                    email: data.value?.tenant?.email || '',
                  },
                }
                deviceFingerprintId = await culqi3DS.generateDevice()

                if (!deviceFingerprintId) {
                  throw new Error('No se pudo identificar el dispositivo para 3DS')
                }
              }

              const installments = readInstallments(token)
              const createCharge = (authentication3DS?: CulqiAuthentication3DS) =>
                api<DirectChargeResponse>(
                  `/subscription/payment-attempts/${attemptId}/charge`,
                  {
                    method: 'POST',
                    body: {
                      sourceId,
                      deviceFingerprintId,
                      installments,
                      ...(authentication3DS ? { authentication3DS } : {}),
                    },
                  },
                )

              let response = await createCharge()
              if (response.status === 'requires_3ds') {
                if (!culqi3DS) {
                  throw new Error('Culqi solicitó 3DS para un método no compatible')
                }
                const authentication3DS = await waitFor3DSAuthentication(culqi3DS, sourceId)
                response = await createCharge(authentication3DS)
              }

              if (response.status !== 'confirmed') {
                throw new Error(response.message || 'El pago no pudo confirmarse')
              }

              if (data.value) {
                data.value = {
                  ...data.value,
                  subscription: response.subscription,
                  access: response.access,
                }
              }
              authStore.setSubscriptionAccess(response.access)
              success(
                response.paymentMethodType === 'yape'
                  ? 'Pago con Yape confirmado'
                  : 'Pago con tarjeta confirmado',
              )
              culqi3DS?.reset()
            } catch (chargeError) {
              error(getRequestErrorMessage(chargeError, 'No se pudo completar el pago con Culqi'))
            } finally {
              isProcessingPayment.value = false
            }
            return
          }

          if (order) {
            culqi.close()
            const currentAction = data.value?.subscription?.paymentAction
            const orderId = readString(order.id)
            if (currentAction && orderId) {
              currentAction.culqiOrder = {
                id: orderId,
                orderNumber:
                  readString(order.order_number) || currentAction.orderNumber,
                paymentCode: readString(order.payment_code),
                state: readString(order.state),
                urlPe: readString(order.url_pe),
                qr: readString(order.qr),
                cuotealo: readString(order.cuotealo),
              }
              currentAction.checkoutUrl =
                currentAction.culqiOrder.urlPe ||
                currentAction.culqiOrder.cuotealo ||
                currentAction.checkoutUrl
            }
            success('Orden de pago generada. Completa el pago antes de su vencimiento.')
            return
          }

          error(readCulqiError(culqi.error))
        }

        culqi.open()
        return
      } catch (checkoutError) {
        if (!checkoutUrl) {
          error(getRequestErrorMessage(checkoutError, 'No se pudo abrir Culqi Checkout'))
          return
        }
      }
    }

    if (culqiOrderId && !hasConfiguredPublicKey && !checkoutUrl) {
      error('La llave pública de Culqi no está configurada para este entorno')
      return
    }

    if (!checkoutUrl) {
      error('No hay un enlace de pago disponible para este intento')
      return
    }

    window.open(checkoutUrl, '_blank', 'noopener,noreferrer')
  }

  const retryAttempt = async () => {
    const attemptId = data.value?.subscription?.paymentAction.paymentAttemptId
    if (!attemptId) return

    try {
      isRetrying.value = true
      const response = await api<{
        success: boolean
        paymentAttemptId: string
        subscription: SubscriptionResponse['subscription']
        access: SubscriptionAccess
      }>(`/subscription/payment-attempts/${attemptId}/retry`, {
        method: 'POST',
      })

      if (data.value) {
        data.value = {
          ...data.value,
          subscription: response.subscription,
          access: response.access,
        }
      }

      authStore.setSubscriptionAccess(response.access)
      success('Se generó un nuevo intento de pago')
    } catch (requestError) {
      error(getRequestErrorMessage(requestError, 'No se pudo reintentar el pago'))
    } finally {
      isRetrying.value = false
    }
  }

  const downloadInvoiceDocument = async (invoice: SubscriptionInvoiceItem, document: 'xml' | 'cdr') => {
    try {
      await documentGuard.submit(async () => {
        const response = await apiResponse(`/subscription/invoices/${invoice.id}/documents/${document}`, {
          method: 'GET',
        })

        if (!response.ok) {
          throw new Error(`No se pudo descargar el documento (${response.status})`)
        }

        const blob = await response.blob()
        const extension = document === 'xml' ? 'xml' : 'zip'
        const fallbackName = `${invoice.invoiceNumber.replace(/[^A-Za-z0-9._-]+/g, '-')}.${extension}`
        const filename = parseDispositionFilename(response.headers.get('content-disposition')) || fallbackName
        triggerBlobDownload(blob, filename)
      })
    } catch (requestError) {
      error(
        getRequestErrorMessage(
          requestError,
          `No se pudo descargar el ${document === 'xml' ? 'XML' : 'CDR'} del comprobante`,
        ),
      )
    }
  }

  const downloadInvoiceAdjustmentDocument = async (
    invoice: SubscriptionInvoiceItem,
    adjustment: SubscriptionInvoiceAdjustmentItem,
    document: 'xml' | 'cdr',
  ) => {
    try {
      await documentGuard.submit(async () => {
        const response = await apiResponse(
          `/subscription/invoices/${invoice.id}/adjustments/${adjustment.id}/documents/${document}`,
          { method: 'GET' },
        )

        if (!response.ok) {
          throw new Error(`No se pudo descargar el documento (${response.status})`)
        }

        const blob = await response.blob()
        const extension = document === 'xml' ? 'xml' : 'zip'
        const filename =
          parseDispositionFilename(response.headers.get('content-disposition')) ||
          `${adjustment.documentNumber}.${extension}`
        triggerBlobDownload(blob, filename)
      })
    } catch (requestError) {
      error(
        getRequestErrorMessage(
          requestError,
          `No se pudo descargar el ${document === 'xml' ? 'XML' : 'CDR'} de la nota`,
        ),
      )
    }
  }

  const downloadInvoicePdf = async (invoice: SubscriptionInvoiceItem) => {
    try {
      await pdfGuard.submit(async () => {
        await generateSubscriptionInvoicePdf(
          {
            issuer: data.value?.issuer || null,
            tenantName: invoice.customerLegalName || data.value?.tenant.legalName || data.value?.tenant.name || 'Cliente',
            tenantDocumentNumber: invoice.customerDocumentNumber,
            invoiceNumber: invoice.invoiceNumber,
            issueDate: invoice.issueDate,
            dueDate: invoice.dueDate,
            paidAt: invoice.paidAt,
            currency: invoice.currency,
            status: translateStatus(invoice.status),
            electronicStatus: translateStatus(invoice.electronicStatus),
            submittedAt: invoice.submittedAt,
            acceptedAt: invoice.acceptedAt,
            rejectedAt: invoice.rejectedAt,
            periodStart: invoice.periodStart,
            periodEnd: invoice.periodEnd,
            subtotalAmount: invoice.subtotalAmount,
            discountAmount: invoice.discountAmount,
            taxAmount: invoice.taxAmount,
            taxRuleSnapshot: invoice.taxRuleSnapshot,
            totalAmount: invoice.totalAmount,
            sunatResponseCode: invoice.sunatResponseCode,
            sunatDescription: invoice.sunatDescription,
            sunatNotes: invoice.sunatNotes,
            items: invoice.items.map((item) => ({
              description: item.description,
              quantity: Number(item.quantity),
              unitPrice: Number(item.unitPrice),
              amount: Number(item.amount),
            })),
          },
          `${invoice.invoiceNumber.replace(/[^A-Za-z0-9._-]+/g, '-')}.pdf`,
        )
      })
    } catch (requestError) {
      error(getRequestErrorMessage(requestError, 'No se pudo generar el PDF del comprobante'))
    }
  }

  return {
    data,
    documentGuard,
    downloadInvoiceAdjustmentDocument,
    downloadInvoiceDocument,
    downloadInvoicePdf,
    isAdministrator,
    isLoading,
    isProcessingPayment,
    isRetrying,
    isSubscriptionExpired,
    loadSubscription,
    openCheckout,
    paymentAction,
    pdfGuard,
    userCapacity,
    restrictedAccessMessage,
    retryAttempt,
    showPaymentAction,
    subscription,
    tenant,
    entitlements,
  }
}
