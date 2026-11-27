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

const createDefaultSubscriptionAccess = (): SubscriptionAccess => ({
  state: 'active',
  shouldShowWarningModal: false,
  daysUntilDue: null,
  nextBillingDate: null,
  subscriptionStatus: null,
  warningTitle: null,
  warningMessage: null,
})

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string>('')
  const businessSlug = ref<string>('')
  const person = reactive<{ firstName: string; lastName: string }>({ firstName: '', lastName: '' })
  const permissions = ref<string[]>([])
  const profiles = ref<AuthProfile[]>([])
  const sessionLoaded = ref<boolean>(false)
  const bootstrapAttempted = ref<boolean>(false)
  const isBootstrapping = ref<boolean>(false)
  const subscriptionAccess = ref<SubscriptionAccess>(createDefaultSubscriptionAccess())
  const entitlements = ref<SubscriptionEntitlement[]>([])
  const subscriptionWarningShown = ref<boolean>(false)

  const setToken = (value: string): void => {
    token.value = value
  }

  const setBusinessSlug = (value: string): void => {
    businessSlug.value = value
  }

  const setPerson = (value: { firstName: string; lastName: string }): void => {
    person.firstName = value.firstName
    person.lastName = value.lastName
  }

  const setPermissions = (value: string[]): void => {
    permissions.value = value
  }

  const setProfiles = (value: AuthProfile[]): void => {
    profiles.value = value
  }

  const setSessionLoaded = (value: boolean): void => {
    sessionLoaded.value = value
  }

  const setBootstrapAttempted = (value: boolean): void => {
    bootstrapAttempted.value = value
  }

  const setBootstrapping = (value: boolean): void => {
    isBootstrapping.value = value
  }

  const setSubscriptionAccess = (value: SubscriptionAccess): void => {
    subscriptionAccess.value = value
  }

  const setEntitlements = (value: SubscriptionEntitlement[]): void => {
    entitlements.value = Array.isArray(value) ? value : []
  }

  const setSubscriptionWarningShown = (value: boolean): void => {
    subscriptionWarningShown.value = value
  }

  const clear = (): void => {
    token.value = ''
    businessSlug.value = ''
    person.firstName = ''
    person.lastName = ''
    permissions.value = []
    profiles.value = []
    sessionLoaded.value = false
    subscriptionAccess.value = createDefaultSubscriptionAccess()
    entitlements.value = []
    subscriptionWarningShown.value = false
  }

  const markAnonymous = (): void => {
    clear()
    bootstrapAttempted.value = true
    isBootstrapping.value = false
  }

  const isAuthenticated = computed(() => !!token.value && sessionLoaded.value)
  const enabledFeatures = computed(() =>
    new Set(entitlements.value.filter((item) => item.enabled).map((item) => item.code)),
  )
  const hasFeature = (code: string): boolean => enabledFeatures.value.has(code)

  return {
    token,
    businessSlug,
    person,
    permissions,
    profiles,
    sessionLoaded,
    bootstrapAttempted,
    isBootstrapping,
    subscriptionAccess,
    entitlements,
    subscriptionWarningShown,
    isAuthenticated,
    enabledFeatures,
    hasFeature,
    setToken,
    setBusinessSlug,
    setPerson,
    setPermissions,
    setProfiles,
    setSessionLoaded,
    setBootstrapAttempted,
    setBootstrapping,
    setSubscriptionAccess,
    setEntitlements,
    setSubscriptionWarningShown,
    clear,
    markAnonymous,
  }
})
