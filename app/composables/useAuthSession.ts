type AuthProfile = {
  profile: string
  id: string
}

type SubscriptionAccess = {
  state: 'active' | 'expiring' | 'expired'
  shouldShowWarningModal: boolean
  daysUntilDue: number | null
  nextBillingDate: string | null
  subscriptionStatus: string | null
  warningTitle: string | null
  warningMessage: string | null
}

type SubscriptionEntitlement = {
  code: string
  enabled: boolean
  source: 'plan' | 'tenant_override'
  limits: unknown | null
  reason?: string | null
  expiresAt?: string | null
}

type AuthSessionResponse = {
  businessSlug: string
  person: { firstName: string; lastName: string }
  permissions: string[]
  profiles: AuthProfile[]
  subscriptionAccess: SubscriptionAccess
  entitlements: SubscriptionEntitlement[]
}

type AuthLoginResponse = {
  success?: boolean
  accessToken?: string
  expiresIn?: number
}

type AuthRefreshResponse = {
  success?: boolean
  accessToken?: string
  expiresIn?: number
}

export const useAuthSession = () => {
  const authStore = useAuthStore()
  const config = useRuntimeConfig()
  const refreshPromise = useState<Promise<boolean> | null>('auth-refresh-promise', () => null)
  const initializePromise = useState<Promise<boolean> | null>('auth-initialize-promise', () => null)

  const requireApiUrl = () => {
    if (!config.public.API_URL) {
      throw new Error('API_URL_MISSING')
    }

    return config.public.API_URL
  }

  const applySession = (response: AuthSessionResponse) => {
    authStore.setBusinessSlug(response.businessSlug)
    authStore.setPerson(response.person)
    authStore.setPermissions(response.permissions)
    authStore.setProfiles(response.profiles)
    authStore.setSubscriptionAccess(response.subscriptionAccess)
    authStore.setEntitlements(response.entitlements || [])
    authStore.setSubscriptionWarningShown(false)
    authStore.setSessionLoaded(true)
    authStore.setBootstrapAttempted(true)
  }

  const clearSession = () => {
    authStore.markAnonymous()
  }

  const fetchSession = async () => {
    const apiUrl = requireApiUrl()

    const response = await $fetch<AuthSessionResponse>(`${apiUrl}/auth/me`, {
      method: 'GET',
      credentials: 'include',
      headers: authStore.token
        ? {
            Authorization: `Bearer ${authStore.token}`,
          }
        : undefined,
    })

    applySession(response)
    return response
  }

  const refreshSession = async (): Promise<boolean> => {
    if (refreshPromise.value) {
      return refreshPromise.value
    }

    refreshPromise.value = (async () => {
      const apiUrl = requireApiUrl()

      try {
        const response = await $fetch<AuthRefreshResponse>(`${apiUrl}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        })

        const accessToken = response.accessToken || ''

        if (!accessToken) {
          throw new Error('ACCESS_TOKEN_MISSING')
        }

        authStore.setToken(accessToken)
        return true
      } catch {
        clearSession()
        return false
      } finally {
        refreshPromise.value = null
      }
    })()

    return refreshPromise.value
  }

  const initializeSession = async (): Promise<boolean> => {
    if (authStore.sessionLoaded) {
      authStore.setBootstrapAttempted(true)
      return true
    }

    if (initializePromise.value) {
      return initializePromise.value
    }

    initializePromise.value = (async () => {
      authStore.setBootstrapping(true)

      try {
        if (!authStore.token) {
          const refreshed = await refreshSession()

          if (!refreshed) {
            return false
          }
        }

        await fetchSession()
        return true
      } catch {
        clearSession()
        return false
      } finally {
        authStore.setBootstrapping(false)
        initializePromise.value = null
      }
    })()

    return initializePromise.value
  }

  const loginSession = async (slug: string, username: string, password: string) => {
    const apiUrl = requireApiUrl()
    const businessSlug = slug.trim()

    const response = await $fetch<AuthLoginResponse>(`${apiUrl}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      body: {
        slug: businessSlug,
        username,
        password,
      },
    })

    const accessToken = response.accessToken || ''

    if (!accessToken) {
      throw new Error('ACCESS_TOKEN_MISSING')
    }

    authStore.setToken(accessToken)
    authStore.setSessionLoaded(false)
    authStore.setBootstrapAttempted(true)

    await fetchSession()

    return response
  }

  const logoutSession = async () => {
    const apiUrl = requireApiUrl()

    try {
      await $fetch(`${apiUrl}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: authStore.token
          ? {
              Authorization: `Bearer ${authStore.token}`,
            }
          : undefined,
      })
    } catch {
      // El logout debe limpiar estado local aunque el backend falle o aun no tenga el endpoint final.
    } finally {
      clearSession()
    }
  }

  return {
    clearSession,
    initializeSession,
    loginSession,
    logoutSession,
    refreshSession,
  }
}
