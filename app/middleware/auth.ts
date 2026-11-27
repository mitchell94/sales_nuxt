import { canAccessPath, getFirstAccessibleHomeRoute } from '~/utils/routeAccess'
import { stripBusinessPrefix, withResolvedBusinessSlug } from '~/composables/useBusinessRoutes'

export default defineNuxtRouteMiddleware(async (to) => {
  const authStore = useAuthStore()
  const { initializeSession, clearSession } = useAuthSession()
  const getBusinessLoginPath = (preferredSlug?: string | null) =>
    withResolvedBusinessSlug('/login', preferredSlug || String(to.params.slug || ''))

  const hasSession = await initializeSession()

  if (!hasSession) {
    return navigateTo(getBusinessLoginPath(String(to.params.slug || '')))
  }

  const sessionSlug = authStore.businessSlug
  const profiles = authStore.profiles.map((profile) => profile.profile)
  const isAdministrator = profiles.includes('administrator')

  if (sessionSlug && String(to.params.slug || '') !== sessionSlug) {
    return navigateTo(withResolvedBusinessSlug(to.path, sessionSlug))
  }

  if (!canAccessPath(to.path, authStore.permissions, profiles)) {
    const fallbackRoute = getFirstAccessibleHomeRoute(authStore.permissions, profiles)

    if (!fallbackRoute) {
      clearSession()
      return navigateTo(getBusinessLoginPath(sessionSlug))
    }

    if (fallbackRoute === stripBusinessPrefix(to.path)) {
      clearSession()
      return navigateTo(getBusinessLoginPath(sessionSlug))
    }

    return navigateTo(withResolvedBusinessSlug(fallbackRoute, sessionSlug))
  }

  if (
    isAdministrator &&
    authStore.subscriptionAccess.state === 'expired' &&
    !stripBusinessPrefix(to.path).startsWith('/home/subscription')
  ) {
    return navigateTo(withResolvedBusinessSlug('/home/subscription', sessionSlug))
  }
})
