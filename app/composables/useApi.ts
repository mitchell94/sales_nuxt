type ApiObjectPayload = object

type ApiMethod =
  | 'GET'
  | 'HEAD'
  | 'PATCH'
  | 'POST'
  | 'PUT'
  | 'DELETE'
  | 'CONNECT'
  | 'OPTIONS'
  | 'TRACE'
  | 'get'
  | 'head'
  | 'patch'
  | 'post'
  | 'put'
  | 'delete'
  | 'connect'
  | 'options'
  | 'trace'
  | undefined

type ApiRequestBaseOptions = Omit<RequestInit, 'body' | 'headers' | 'method' | 'credentials'> & {
  headers?: HeadersInit
  auth?: boolean
  idempotencyKey?: string | null
  retryOn401?: boolean
  redirectOnAuthFailure?: boolean
  credentials?: RequestCredentials
  query?: ApiObjectPayload
  method?: ApiMethod
}

type ApiJsonRequestOptions = ApiRequestBaseOptions & {
  body?: BodyInit | ApiObjectPayload | null
}

type ApiRawRequestOptions = ApiRequestBaseOptions & {
  body?: BodyInit | null
}

const createRequestHeaders = (
  headers: HeadersInit | undefined,
  token: string,
  auth: boolean,
  idempotencyKey?: string | null,
) => {
  const resolvedHeaders = new Headers(headers)

  if (auth && token) {
    resolvedHeaders.set('Authorization', `Bearer ${token}`)
  }

  if (idempotencyKey) {
    resolvedHeaders.set('Idempotency-Key', idempotencyKey)
  }

  return resolvedHeaders
}

type ApiError = {
  response?: {
    status?: number
  }
}

export const useApi = () => {
  const config = useRuntimeConfig()
  const authStore = useAuthStore()
  const { refreshSession, clearSession } = useAuthSession()
  const { getBusinessLoginPath, withBusinessSlug } = useBusinessRoutes()

  const getApiUrl = () => {
    if (!config.public.API_URL) {
      throw new Error('API_URL_MISSING')
    }

    return config.public.API_URL
  }

  const resolveUrl = (url: string) => {
    if (/^https?:\/\//.test(url)) {
      return url
    }

    return `${getApiUrl()}${url}`
  }

  const handleUnauthorized = async (redirectOnAuthFailure: boolean) => {
    clearSession()

    if (redirectOnAuthFailure) {
      await navigateTo(getBusinessLoginPath())
    }
  }

  const handleSubscriptionExpired = async () => {
    authStore.setSubscriptionAccess({
      state: 'expired',
      shouldShowWarningModal: false,
      daysUntilDue: null,
      nextBillingDate: null,
      subscriptionStatus: 'expired',
      warningTitle: 'Licencia vencida',
      warningMessage:
        'La suscripción de la negocio requiere pago para reactivar el acceso completo.',
    })

    const isAdministrator = authStore.profiles.some((profile) => profile.profile === 'administrator')
    if (isAdministrator) {
      await navigateTo(withBusinessSlug('/home/subscription'))
    }
  }

  const api = async <T>(
    url: string,
    options: ApiJsonRequestOptions = {},
    hasRetried = false,
  ): Promise<T> => {
    const {
      auth = true,
      retryOn401 = auth,
      redirectOnAuthFailure = true,
      credentials,
      headers,
      idempotencyKey,
      ...fetchOptions
    } = options

    try {
      return await $fetch<T>(resolveUrl(url), {
        ...fetchOptions,
        credentials,
        headers: createRequestHeaders(headers, authStore.token, auth, idempotencyKey),
      })
    } catch (error) {
      const status = (error as ApiError)?.response?.status

      if (status === 401 && auth && retryOn401 && !hasRetried) {
        const refreshed = await refreshSession()

        if (refreshed) {
          return api<T>(url, options, true)
        }

        await handleUnauthorized(redirectOnAuthFailure)
      }

      if (status === 401) {
        await handleUnauthorized(redirectOnAuthFailure)
      }

      if (status === 402) {
        await handleSubscriptionExpired()
      }

      throw error
    }
  }

  const apiResponse = async (
    url: string,
    options: ApiRawRequestOptions = {},
    hasRetried = false,
  ): Promise<Response> => {
    const {
      auth = true,
      retryOn401 = auth,
      redirectOnAuthFailure = true,
      credentials,
      headers,
      idempotencyKey,
      ...fetchOptions
    } = options

    const response = await fetch(resolveUrl(url), {
      ...fetchOptions,
      credentials,
      headers: createRequestHeaders(headers, authStore.token, auth, idempotencyKey),
    })

    if (response.status === 401 && auth && retryOn401 && !hasRetried) {
      const refreshed = await refreshSession()

      if (refreshed) {
        return apiResponse(url, options, true)
      }

      await handleUnauthorized(redirectOnAuthFailure)
      throw new Error('UNAUTHORIZED')
    }

    if (response.status === 401) {
      await handleUnauthorized(redirectOnAuthFailure)
      throw new Error('UNAUTHORIZED')
    }

    if (response.status === 402) {
      await handleSubscriptionExpired()
    }

    return response
  }

  return { api, apiResponse }
}
